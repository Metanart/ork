import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { buildPipelinePreset } from '@metanart/agent-pipeline-builder'

import { readTaskJournal } from '@/tasks'
import {
  ARCHITECT_ANSWERS_WITH_DESIGN,
  createReadGivenDocumentAnswer,
  createScriptedPipelineAgents,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
  FINISH_DESIGN,
  FINISH_FINDINGS,
  openScriptedPipelineRun,
  readSystemMessageContents,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedAnswersByAgentPresetName,
  type TScriptedPipelineAgents,
  type TScriptedPipelineRun,
  useTemporaryDirectories,
  WRITE_FINDINGS
} from '@/test-fixtures'

import type { TPipelineRun, TPipelineSession } from './pipeline-run.types.js'
import { reviewPipelineWorkStep } from './review-pipeline-work-step.js'
import { runPipelineWorkStep } from './run-pipeline-work-step.js'

const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'
const ROUND_COUNT_LIMIT_TEXT =
  'The cycle of the pipeline you work in has a limit on its rounds, and the first round counts too. Leave nothing for a later round that you can finish in this one.'

const FIRST_DESIGN_TEXT = 'The design of the first round.'
const SECOND_DESIGN_TEXT = 'The design of the second round.'

const createTemporaryDirectory = useTemporaryDirectories()

function createArchitectAnswers(designText: string): readonly TScriptedAnswer[] {
  return [createWriteDocumentAnswer('design', designText), FINISH_DESIGN, SAY_DONE]
}

type TReviewedRound = TScriptedPipelineRun & {
  readonly workSessions: readonly TPipelineSession[]
  readonly reviewedRun: TPipelineRun
}

async function runDesignRound(
  answersByAgentPresetName: TScriptedAnswersByAgentPresetName
): Promise<TReviewedRound> {
  const scriptedPipelineRun = await openScriptedPipelineRun({
    tasksDirectory: join(await createTemporaryDirectory(), 'tasks'),
    answersByAgentPresetName
  })
  const { pipelineRun, designCyclePreset, stepOptions } = scriptedPipelineRun
  const stepRunOptions = { ...stepOptions, pipelineRun, cyclePreset: designCyclePreset }
  const { sessions: workSessions } = await runPipelineWorkStep(stepRunOptions)
  return {
    ...scriptedPipelineRun,
    workSessions,
    reviewedRun: await reviewPipelineWorkStep({ ...stepRunOptions, workSessions })
  }
}

type TLaterReviewedRound = TReviewedRound & {
  readonly laterAgents: TScriptedPipelineAgents
}

async function runLaterDesignRound(
  laterReviewerAnswers: readonly TScriptedAnswer[]
): Promise<TLaterReviewedRound> {
  const firstReviewedRound = await runDesignRound({
    architect: createArchitectAnswers(FIRST_DESIGN_TEXT),
    reviewer: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
  })
  const { reviewedRun, designCyclePreset, stepOptions } = firstReviewedRound
  const laterAgents = createScriptedPipelineAgents({
    architect: createArchitectAnswers(SECOND_DESIGN_TEXT),
    reviewer: laterReviewerAnswers
  })
  const laterStepOptions = {
    ...stepOptions,
    agentByName: laterAgents.agentByName,
    agentPresetByName: laterAgents.agentPresetByName,
    pipelineRun: reviewedRun,
    cyclePreset: designCyclePreset
  }
  const { sessions: workSessions } = await runPipelineWorkStep(laterStepOptions)
  return {
    ...firstReviewedRound,
    laterAgents,
    workSessions,
    reviewedRun: await reviewPipelineWorkStep({ ...laterStepOptions, workSessions })
  }
}

describe('reviewPipelineWorkStep', () => {
  it('gives the session the task of the first round of its step', async () => {
    const { designCyclePreset, scriptedAgents } = await runDesignRound({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN,
      reviewer: [SAY_DONE]
    })

    expect(scriptedAgents.scriptedModelByName.reviewer.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: designCyclePreset.round.steps.review.sessionTask.firstRound
          })
        ]
      })
    )
  })

  it('tells the session the result of the work step of this round', async () => {
    const { scriptedAgents } = await runDesignRound({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN,
      reviewer: [SAY_DONE]
    })

    expect(
      readSystemMessageContents(scriptedAgents.scriptedModelByName.reviewer.prompts[0])
    ).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step wrote in this round.' +
        '\n\n' +
        ROUND_COUNT_LIMIT_TEXT
    )
  })

  it('adds the round with the verdict of the review to its cycle', async () => {
    const { reviewedRun } = await runDesignRound({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN,
      reviewer: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(reviewedRun.cycles).toEqual([
      {
        name: 'design',
        rounds: [
          {
            outcome: 'approved',
            sessions: [
              expect.objectContaining({ stepKind: 'work', sessionPath: 'sessions/001-architect' }),
              expect.objectContaining({
                stepKind: 'review',
                agentPresetName: 'reviewer',
                sessionPath: 'sessions/002-reviewer',
                verdict: 'approved'
              })
            ]
          }
        ]
      }
    ])
  })

  it('adds a round that did not finish without a review when the work step finished no result', async () => {
    const { reviewedRun, scriptedAgents } = await runDesignRound({
      architect: [SAY_DONE],
      reviewer: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect({
      rounds: reviewedRun.cycles.at(-1)?.rounds,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toEqual({
      rounds: [
        {
          outcome: 'not-finished',
          sessions: [
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] }),
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] }),
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] })
          ]
        }
      ],
      reviewerCallCount: 0
    })
  })

  it('adds a round that did not finish without a review when the work step finished another document and no result', async () => {
    const { reviewedRun, scriptedAgents } = await runDesignRound({
      architect: [WRITE_FINDINGS, FINISH_FINDINGS, SAY_DONE],
      reviewer: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect({
      rounds: reviewedRun.cycles.at(-1)?.rounds,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toEqual({
      rounds: [
        {
          outcome: 'not-finished',
          sessions: [
            expect.objectContaining({
              stepKind: 'work',
              finishedDocuments: [expect.objectContaining({ kind: 'findings' })]
            }),
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] }),
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] })
          ]
        }
      ],
      reviewerCallCount: 0
    })
  })

  it('opens no session of the review step when the work step finished no result', async () => {
    const { taskFolder } = await runDesignRound({
      architect: [SAY_DONE],
      reviewer: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect({
      sessionFolders: await readdir(taskFolder.sessionsDirectory),
      journal: await readTaskJournal(taskFolder)
    }).toMatchObject({
      sessionFolders: ['001-architect', '002-architect', '003-architect'],
      journal: [
        { type: 'session-started', agentId: 'architect' },
        { type: 'session-finished', number: 1 },
        { type: 'session-started', agentId: 'architect' },
        { type: 'session-finished', number: 2 },
        { type: 'session-started', agentId: 'architect' },
        { type: 'session-finished', number: 3 }
      ]
    })
  })

  it('adds a round that did not finish when the review submitted no verdict', async () => {
    const { reviewedRun } = await runDesignRound({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN,
      reviewer: [SAY_DONE]
    })

    expect(reviewedRun.cycles.at(-1)?.rounds.at(-1)?.outcome).toBe('not-finished')
  })
})

describe('reviewPipelineWorkStep after a work session that a limit ended', () => {
  it('adds a round that did not finish without a review', async () => {
    const scriptedPipelineRun = await openScriptedPipelineRun({
      tasksDirectory: join(await createTemporaryDirectory(), 'tasks'),
      answersByAgentPresetName: { reviewer: REVIEWER_ANSWERS_WITH_APPROVAL }
    })
    const { pipelineRun, designCyclePreset, scriptedAgents, stepOptions } = scriptedPipelineRun
    const limitedArchitect = createScriptedRoundAgent('architect', ARCHITECT_ANSWERS_WITH_DESIGN, {
      agentStepLimit: 2
    })
    const stepRunOptions = {
      ...stepOptions,
      agentByName: { ...stepOptions.agentByName, architect: limitedArchitect.roundAgent.agent },
      agentPresetByName: {
        ...stepOptions.agentPresetByName,
        architect: limitedArchitect.roundAgent.agentPreset
      },
      pipelineRun,
      cyclePreset: designCyclePreset
    }
    const { sessions: workSessions } = await runPipelineWorkStep(stepRunOptions)

    const reviewedRun = await reviewPipelineWorkStep({ ...stepRunOptions, workSessions })

    expect({
      firstWorkSession: {
        endReason: workSessions[0]?.endReason,
        finishedDocuments: workSessions[0]?.finishedDocuments
      },
      rounds: reviewedRun.cycles.at(-1)?.rounds,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toEqual({
      firstWorkSession: {
        endReason: 'agent-step-limit',
        finishedDocuments: [expect.objectContaining({ kind: 'design' })]
      },
      rounds: [{ outcome: 'not-finished', sessions: workSessions }],
      reviewerCallCount: 0
    })
  })
})

async function runDesignRoundWithStepCount(
  architectAnswers: readonly TScriptedAnswer[],
  stepCountStopEffect: 'end-after-pipeline-step' | 'end-after-round'
): Promise<TReviewedRound> {
  const scriptedPipelineRun = await openScriptedPipelineRun({
    tasksDirectory: join(await createTemporaryDirectory(), 'tasks'),
    answersByAgentPresetName: {
      architect: architectAnswers,
      reviewer: REVIEWER_ANSWERS_WITH_APPROVAL
    }
  })
  const { pipelineRun, designCyclePreset, scriptedAgents, stepOptions } = scriptedPipelineRun
  const stepRunOptions = { ...stepOptions, pipelineRun, cyclePreset: designCyclePreset }
  const { sessions: workSessions } = await runPipelineWorkStep(stepRunOptions)
  const { limits: pipelineLimits } = buildPipelinePreset(
    {
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { 'pipeline-step-count': 1 },
      limitStopEffects: { 'pipeline-step-count': stepCountStopEffect }
    },
    scriptedAgents.agentPresetByName
  )
  return {
    ...scriptedPipelineRun,
    workSessions,
    reviewedRun: await reviewPipelineWorkStep({ ...stepRunOptions, workSessions, pipelineLimits })
  }
}

describe('reviewPipelineWorkStep with a step count of the pipeline', () => {
  it('adds a round that did not finish without a review when the work step reached the step count', async () => {
    const { reviewedRun, workSessions, scriptedAgents } = await runDesignRoundWithStepCount(
      ARCHITECT_ANSWERS_WITH_DESIGN,
      'end-after-pipeline-step'
    )

    expect({
      rounds: reviewedRun.cycles.at(-1)?.rounds,
      stop: reviewedRun.stop,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toEqual({
      rounds: [{ outcome: 'not-finished', sessions: workSessions }],
      stop: { scope: 'pipeline', limit: 'pipeline-step-count' },
      reviewerCallCount: 0
    })
  })

  it('reviews the work when the step count lets the round of the work step finish', async () => {
    const { reviewedRun } = await runDesignRoundWithStepCount(
      ARCHITECT_ANSWERS_WITH_DESIGN,
      'end-after-round'
    )

    expect({ rounds: reviewedRun.cycles.at(-1)?.rounds, stop: reviewedRun.stop }).toEqual({
      rounds: [
        {
          outcome: 'approved',
          sessions: [
            expect.objectContaining({ stepKind: 'work' }),
            expect.objectContaining({ stepKind: 'review', verdict: 'approved' })
          ]
        }
      ],
      stop: undefined
    })
  })

  it('records no stop of the step count when the work step finished no result for a review', async () => {
    const { reviewedRun } = await runDesignRoundWithStepCount([SAY_DONE], 'end-after-pipeline-step')

    expect({ rounds: reviewedRun.cycles.at(-1)?.rounds, stop: reviewedRun.stop }).toEqual({
      rounds: [
        {
          outcome: 'not-finished',
          sessions: [
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] }),
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] }),
            expect.objectContaining({ stepKind: 'work', finishedDocuments: [] })
          ]
        }
      ],
      stop: undefined
    })
  })
})

describe('reviewPipelineWorkStep after a round that required changes', () => {
  it('gives the session the task of a later round of its step', async () => {
    const { designCyclePreset, laterAgents } = await runLaterDesignRound([SAY_DONE])

    expect(laterAgents.scriptedModelByName.reviewer.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: designCyclePreset.round.steps.review.sessionTask.laterRound
          })
        ]
      })
    )
  })

  it('tells the session the findings of the previous round', async () => {
    const { laterAgents } = await runLaterDesignRound([SAY_DONE])

    expect(
      readSystemMessageContents(laterAgents.scriptedModelByName.reviewer.prompts[0])
    ).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step wrote in this round.' +
        '\n- /given-documents/findings.md: The findings that the review step wrote in the previous round.' +
        '\n\n' +
        ROUND_COUNT_LIMIT_TEXT
    )
  })

  it('gives the session the result of the work step of this round, not of the previous round', async () => {
    const { laterAgents } = await runLaterDesignRound([
      createReadGivenDocumentAnswer('design.md'),
      SAY_DONE
    ])

    const promptText = JSON.stringify(laterAgents.scriptedModelByName.reviewer.prompts[1])
    expect(promptText).toContain(SECOND_DESIGN_TEXT)
    expect(promptText).not.toContain(FIRST_DESIGN_TEXT)
  })

  it('adds the round after the rounds of its cycle', async () => {
    const { reviewedRun } = await runLaterDesignRound(REVIEWER_ANSWERS_WITH_APPROVAL)

    expect(reviewedRun.cycles.at(-1)?.rounds.map((round) => round.outcome)).toEqual([
      'changes-required',
      'approved'
    ])
  })

  it('refuses a previous round whose review finished no findings', async () => {
    const { reviewedRun, workSessions, designCyclePreset, stepOptions } = await runDesignRound({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN,
      reviewer: [SUBMIT_CHANGES_REQUIRED, SAY_DONE]
    })

    await expect(
      reviewPipelineWorkStep({
        ...stepOptions,
        pipelineRun: reviewedRun,
        cyclePreset: designCyclePreset,
        workSessions
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_DOCUMENT_MISSING',
      details: { cycleName: 'design', stepKind: 'review', documentKind: 'findings' }
    })
  })

  it('starts no session for a previous round that it refuses', async () => {
    const { taskFolder, reviewedRun, workSessions, designCyclePreset, stepOptions } =
      await runDesignRound({
        architect: ARCHITECT_ANSWERS_WITH_DESIGN,
        reviewer: [SUBMIT_CHANGES_REQUIRED, SAY_DONE]
      })
    const laterAgents = createScriptedPipelineAgents({ reviewer: REVIEWER_ANSWERS_WITH_APPROVAL })
    const journalBeforeStep = await readTaskJournal(taskFolder)

    await reviewPipelineWorkStep({
      ...stepOptions,
      agentByName: laterAgents.agentByName,
      agentPresetByName: laterAgents.agentPresetByName,
      pipelineRun: reviewedRun,
      cyclePreset: designCyclePreset,
      workSessions
    }).catch(() => undefined)

    expect({
      reviewerCallCount: laterAgents.scriptedModelByName.reviewer.prompts.length,
      journal: await readTaskJournal(taskFolder)
    }).toEqual({ reviewerCallCount: 0, journal: journalBeforeStep })
  })
})

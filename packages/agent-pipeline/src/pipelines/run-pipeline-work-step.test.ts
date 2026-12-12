import { readFile } from 'node:fs/promises'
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
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_DESIGN,
  FINISH_HANDOVER,
  openScriptedPipelineRun,
  readSystemMessageContents,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  SCRIPTED_PIPELINE_TASK_TEXT,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedAnswersByAgentPresetName,
  type TScriptedPipelineAgents,
  type TScriptedPipelineRun,
  type TScriptedRoundAgentOptions,
  useTemporaryDirectories,
  WRITE_HANDOVER,
  writeFilledDocumentText
} from '@/test-fixtures'

import type { TPipelineRun } from './pipeline-run.types.js'
import { reviewPipelineWorkStep } from './review-pipeline-work-step.js'
import { runPipelineWorkStep } from './run-pipeline-work-step.js'
import { startPipelineCycle } from './start-pipeline-cycle.js'

const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'
const ROUND_COUNT_LIMIT_TEXT =
  'The cycle of the pipeline you work in has a limit on its rounds, and the first round counts too. Leave nothing for a later round that you can finish in this one.'
const FIRST_DESIGN_TEXT = 'The design of the first round.'
const SECOND_DESIGN_TEXT = 'The design of the second round.'
const FILLED_DESIGN_TEXT = writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.design)
const READ_TASK = createReadGivenDocumentAnswer('task.md')

const createTemporaryDirectory = useTemporaryDirectories()

async function openRun(
  answersByAgentPresetName: TScriptedAnswersByAgentPresetName
): Promise<TScriptedPipelineRun> {
  return openScriptedPipelineRun({
    tasksDirectory: join(await createTemporaryDirectory(), 'tasks'),
    answersByAgentPresetName
  })
}

async function runArchitectWorkStep(
  answers: readonly TScriptedAnswer[],
  agentOptions: TScriptedRoundAgentOptions
): Promise<TScriptedPipelineRun> {
  const scriptedPipelineRun = await openRun({})
  const { pipelineRun, designCyclePreset, stepOptions } = scriptedPipelineRun
  const { roundAgent } = createScriptedRoundAgent('architect', answers, agentOptions)
  await runPipelineWorkStep({
    ...stepOptions,
    agentByName: { ...stepOptions.agentByName, architect: roundAgent.agent },
    agentPresetByName: { ...stepOptions.agentPresetByName, architect: roundAgent.agentPreset },
    pipelineRun,
    cyclePreset: designCyclePreset
  })
  return scriptedPipelineRun
}

type TLaterStep = {
  readonly scriptedPipelineRun: TScriptedPipelineRun
  /** The run after the first round of the cycle "design". */
  readonly pipelineRun: TPipelineRun
  readonly laterAgents: TScriptedPipelineAgents
  readonly laterStepOptions: TScriptedPipelineRun['stepOptions']
}

async function runFirstDesignRound(
  firstReviewerAnswers: readonly TScriptedAnswer[],
  laterAnswersByAgentPresetName: TScriptedAnswersByAgentPresetName
): Promise<TLaterStep> {
  const scriptedPipelineRun = await openRun({
    architect: ARCHITECT_ANSWERS_WITH_DESIGN,
    reviewer: firstReviewerAnswers
  })
  const { pipelineRun, designCyclePreset, stepOptions } = scriptedPipelineRun
  const firstStepOptions = { ...stepOptions, pipelineRun, cyclePreset: designCyclePreset }
  const { sessions: workSessions } = await runPipelineWorkStep(firstStepOptions)
  const laterAgents = createScriptedPipelineAgents(laterAnswersByAgentPresetName)
  return {
    scriptedPipelineRun,
    pipelineRun: await reviewPipelineWorkStep({ ...firstStepOptions, workSessions }),
    laterAgents,
    laterStepOptions: {
      ...stepOptions,
      agentByName: laterAgents.agentByName,
      agentPresetByName: laterAgents.agentPresetByName
    }
  }
}

function startDevelopCycle(pipelineRun: TPipelineRun): TPipelineRun {
  const developRun = startPipelineCycle({ pipelineRun, cycleName: 'develop' })
  if (developRun === undefined) {
    throw new Error('The run of the test did not start the cycle "develop"')
  }
  return developRun
}

type TDesignRoundAnswers = {
  readonly designText: string
  readonly reviewerAnswers: readonly TScriptedAnswer[]
}

async function runDesignRounds(
  scriptedPipelineRun: TScriptedPipelineRun,
  pipelineRun: TPipelineRun,
  designRounds: readonly TDesignRoundAnswers[]
): Promise<TPipelineRun> {
  const [designRound, ...laterDesignRounds] = designRounds
  if (designRound === undefined) {
    return pipelineRun
  }
  const roundAgents = createScriptedPipelineAgents({
    architect: [
      createWriteDocumentAnswer('design', designRound.designText),
      FINISH_DESIGN,
      SAY_DONE
    ],
    reviewer: designRound.reviewerAnswers
  })
  const roundStepOptions = {
    ...scriptedPipelineRun.stepOptions,
    agentByName: roundAgents.agentByName,
    agentPresetByName: roundAgents.agentPresetByName,
    pipelineRun,
    cyclePreset: scriptedPipelineRun.designCyclePreset
  }
  const { sessions: workSessions } = await runPipelineWorkStep(roundStepOptions)
  const reviewedRun = await reviewPipelineWorkStep({ ...roundStepOptions, workSessions })
  return runDesignRounds(scriptedPipelineRun, reviewedRun, laterDesignRounds)
}

describe('runPipelineWorkStep', () => {
  it('gives the session the task of the first round of its step', async () => {
    const { pipelineRun, designCyclePreset, scriptedAgents, stepOptions } = await openRun({
      architect: [SAY_DONE]
    })

    await runPipelineWorkStep({ ...stepOptions, pipelineRun, cyclePreset: designCyclePreset })

    expect(scriptedAgents.scriptedModelByName.architect.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: designCyclePreset.round.steps.work.sessionTask.firstRound
          })
        ]
      })
    )
  })

  it('gives the session the task of the run as a given document', async () => {
    const { pipelineRun, designCyclePreset, scriptedAgents, stepOptions } = await openRun({
      architect: [READ_TASK, SAY_DONE]
    })

    await runPipelineWorkStep({ ...stepOptions, pipelineRun, cyclePreset: designCyclePreset })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.architect.prompts[1])).toContain(
      SCRIPTED_PIPELINE_TASK_TEXT
    )
  })

  it('tells the session its given documents and the limit texts of its step', async () => {
    const { pipelineRun, designCyclePreset, scriptedAgents, stepOptions } = await openRun({
      architect: [SAY_DONE]
    })

    await runPipelineWorkStep({ ...stepOptions, pipelineRun, cyclePreset: designCyclePreset })

    expect(
      readSystemMessageContents(scriptedAgents.scriptedModelByName.architect.prompts[0])
    ).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n\n' +
        ROUND_COUNT_LIMIT_TEXT
    )
  })

  it('returns the session with the kind of its step and the name of its agent preset', async () => {
    const { pipelineRun, designCyclePreset, stepOptions } = await openRun({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN
    })

    const {
      sessions: [workSession]
    } = await runPipelineWorkStep({
      ...stepOptions,
      pipelineRun,
      cyclePreset: designCyclePreset
    })

    expect(workSession).toMatchObject({
      stepKind: 'work',
      agentPresetName: 'architect',
      sessionPath: 'sessions/001-architect',
      endReason: 'agent-ended',
      finishedDocuments: [expect.objectContaining({ kind: 'design' })]
    })
  })

  it('names the finished documents of the session with their paths in the folder of the task', async () => {
    const { pipelineRun, designCyclePreset, stepOptions } = await openRun({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN
    })

    const {
      sessions: [workSession]
    } = await runPipelineWorkStep({
      ...stepOptions,
      pipelineRun,
      cyclePreset: designCyclePreset
    })

    expect(workSession?.finishedDocuments).toEqual([
      { kind: 'design', path: 'sessions/001-architect/documents/design.md' }
    ])
  })

  it('keeps the finished documents of the session in the folder of the task', async () => {
    const { taskFolder, pipelineRun, designCyclePreset, stepOptions } = await openRun({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN
    })

    await runPipelineWorkStep({ ...stepOptions, pipelineRun, cyclePreset: designCyclePreset })

    expect(
      await readFile(
        join(taskFolder.taskDirectory, 'sessions', '001-architect', 'documents', 'design.md'),
        'utf8'
      )
    ).toBe(FILLED_DESIGN_TEXT)
  })

  it('returns the session with the count of its steps and its tokens and without a verdict', async () => {
    const { pipelineRun, designCyclePreset, stepOptions } = await openRun({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN
    })

    const {
      sessions: [workSession]
    } = await runPipelineWorkStep({
      ...stepOptions,
      pipelineRun,
      cyclePreset: designCyclePreset
    })

    expect(workSession).toMatchObject({
      verdict: null,
      agentStepCount: 3,
      inputTokenCount: 36,
      outputTokenCount: 15,
      cachedInputTokenCount: 0,
      totalTokenCount: 51
    })
  })

  it('writes the name of the agent preset and the role of its agent into the journal', async () => {
    const { taskFolder, pipelineRun, stepOptions } = await openRun({})
    const architect = createScriptedRoundAgent('architect', [SAY_DONE])
    const reviewer = createScriptedRoundAgent('reviewer', [])
    const agentPresetByName = {
      'lead-architect': architect.roundAgent.agentPreset,
      reviewer: reviewer.roundAgent.agentPreset
    }
    const [cyclePreset] = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'design',
            round: {
              steps: {
                work: { agentPresetName: 'lead-architect', resultDocumentKind: 'design' },
                review: { agentPresetName: 'reviewer' }
              }
            }
          }
        ]
      },
      agentPresetByName
    ).cycles
    if (cyclePreset === undefined) {
      throw new Error('The pipeline preset of the test has no cycle')
    }

    await runPipelineWorkStep({
      ...stepOptions,
      agentByName: {
        'lead-architect': architect.roundAgent.agent,
        reviewer: reviewer.roundAgent.agent
      },
      agentPresetByName,
      pipelineRun,
      cyclePreset
    })

    expect(await readTaskJournal(taskFolder)).toContainEqual(
      expect.objectContaining({
        type: 'session-started',
        agentId: 'lead-architect',
        role: 'architect',
        sessionPath: 'sessions/001-lead-architect'
      })
    )
  })

  it('records the end of the session in the journal of the task', async () => {
    const { taskFolder, pipelineRun, designCyclePreset, stepOptions } = await openRun({
      architect: ARCHITECT_ANSWERS_WITH_DESIGN
    })

    await runPipelineWorkStep({ ...stepOptions, pipelineRun, cyclePreset: designCyclePreset })

    expect(await readTaskJournal(taskFolder)).toMatchObject([
      { type: 'session-started' },
      {
        type: 'session-finished',
        number: 1,
        status: 'agent-ended',
        contractFiles: [{ kind: 'design', path: 'sessions/001-architect/documents/design.md' }],
        usage: { inputTokens: 36, outputTokens: 15, cachedInputTokens: 0, totalTokens: 51 }
      }
    ])
  })

  it('records in the journal of the task that the step limit ended the session', async () => {
    const { taskFolder } = await runArchitectWorkStep([READ_TASK, READ_TASK, READ_TASK], {
      agentStepLimit: 2
    })

    expect((await readTaskJournal(taskFolder)).slice(0, 2)).toMatchObject([
      { type: 'session-started' },
      { type: 'session-finished', status: 'agent-step-limit' }
    ])
  })

  it('records in the journal of the task that the same steps in a row ended the session', async () => {
    const { taskFolder } = await runArchitectWorkStep([READ_TASK, READ_TASK, READ_TASK], {})

    expect((await readTaskJournal(taskFolder)).slice(0, 2)).toMatchObject([
      { type: 'session-started' },
      { type: 'session-finished', status: 'repeated-agent-step-limit' }
    ])
  })

  it('records the tokens that the model reports in the journal of the task', async () => {
    const { taskFolder } = await runArchitectWorkStep([SAY_DONE], {
      usage: { inputTokens: 12, outputTokens: 5, totalTokens: 20, cachedInputTokens: 8 }
    })

    expect((await readTaskJournal(taskFolder)).slice(0, 2)).toMatchObject([
      { type: 'session-started' },
      {
        type: 'session-finished',
        usage: { inputTokens: 12, outputTokens: 5, cachedInputTokens: 8, totalTokens: 20 }
      }
    ])
  })

  it('refuses a step whose agent preset has no agent', async () => {
    const { pipelineRun, designCyclePreset, stepOptions } = await openRun({})

    await expect(
      runPipelineWorkStep({
        ...stepOptions,
        agentByName: {},
        pipelineRun,
        cyclePreset: designCyclePreset
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_AGENT_MISSING',
      details: { agentPresetName: 'architect' }
    })
  })

  it('refuses a step whose agent has no agent preset', async () => {
    const { pipelineRun, designCyclePreset, stepOptions } = await openRun({})

    await expect(
      runPipelineWorkStep({
        ...stepOptions,
        agentPresetByName: {},
        pipelineRun,
        cyclePreset: designCyclePreset
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_AGENT_MISSING',
      details: { agentPresetName: 'architect' }
    })
  })

  it('refuses a cycle that the run has not started', async () => {
    const { pipelineRun, developCyclePreset, stepOptions } = await openRun({})

    await expect(
      runPipelineWorkStep({ ...stepOptions, pipelineRun, cyclePreset: developCyclePreset })
    ).rejects.toMatchObject({
      code: 'PIPELINE_CYCLE_NOT_STARTED',
      details: { cycleName: 'develop' }
    })
  })
})

describe('runPipelineWorkStep after a round that required changes', () => {
  it('gives the session the task of a later round of its step', async () => {
    const { scriptedPipelineRun, pipelineRun, laterAgents, laterStepOptions } =
      await runFirstDesignRound(REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED, { architect: [SAY_DONE] })
    const { designCyclePreset } = scriptedPipelineRun

    await runPipelineWorkStep({ ...laterStepOptions, pipelineRun, cyclePreset: designCyclePreset })

    expect(laterAgents.scriptedModelByName.architect.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: designCyclePreset.round.steps.work.sessionTask.laterRound
          })
        ]
      })
    )
  })

  it('tells the session the documents of the previous round', async () => {
    const { scriptedPipelineRun, pipelineRun, laterAgents, laterStepOptions } =
      await runFirstDesignRound(REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED, { architect: [SAY_DONE] })

    await runPipelineWorkStep({
      ...laterStepOptions,
      pipelineRun,
      cyclePreset: scriptedPipelineRun.designCyclePreset
    })

    expect(
      readSystemMessageContents(laterAgents.scriptedModelByName.architect.prompts[0])
    ).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step wrote in the previous round.' +
        '\n- /given-documents/findings.md: The findings that the review step wrote in the previous round.' +
        '\n\n' +
        ROUND_COUNT_LIMIT_TEXT
    )
  })

  it('refuses a previous round whose review finished no findings', async () => {
    const { scriptedPipelineRun, pipelineRun, laterStepOptions } = await runFirstDesignRound(
      [SUBMIT_CHANGES_REQUIRED, SAY_DONE],
      { architect: [SAY_DONE] }
    )

    await expect(
      runPipelineWorkStep({
        ...laterStepOptions,
        pipelineRun,
        cyclePreset: scriptedPipelineRun.designCyclePreset
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_DOCUMENT_MISSING',
      details: { cycleName: 'design', stepKind: 'review', documentKind: 'findings' }
    })
  })

  it('refuses a previous round whose review finished another document and no findings', async () => {
    const { scriptedPipelineRun, pipelineRun, laterStepOptions } = await runFirstDesignRound(
      [WRITE_HANDOVER, FINISH_HANDOVER, SUBMIT_CHANGES_REQUIRED, SAY_DONE],
      { architect: [SAY_DONE] }
    )

    await expect(
      runPipelineWorkStep({
        ...laterStepOptions,
        pipelineRun,
        cyclePreset: scriptedPipelineRun.designCyclePreset
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_DOCUMENT_MISSING',
      details: { cycleName: 'design', stepKind: 'review', documentKind: 'findings' }
    })
  })

  it('refuses a previous round whose work step finished no result', async () => {
    const { pipelineRun, designCyclePreset, stepOptions } = await openRun({
      architect: [SAY_DONE]
    })

    await expect(
      runPipelineWorkStep({
        ...stepOptions,
        pipelineRun: {
          ...pipelineRun,
          cycles: [{ name: 'design', rounds: [{ outcome: 'changes-required', sessions: [] }] }]
        },
        cyclePreset: designCyclePreset
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_DOCUMENT_MISSING',
      details: { cycleName: 'design', stepKind: 'work', documentKind: 'design' }
    })
  })

  it('starts no session for a previous round that it refuses', async () => {
    const { scriptedPipelineRun, pipelineRun, laterAgents, laterStepOptions } =
      await runFirstDesignRound([SUBMIT_CHANGES_REQUIRED, SAY_DONE], { architect: [SAY_DONE] })
    const { taskFolder, designCyclePreset } = scriptedPipelineRun
    const journalBeforeStep = await readTaskJournal(taskFolder)

    await runPipelineWorkStep({
      ...laterStepOptions,
      pipelineRun,
      cyclePreset: designCyclePreset
    }).catch(() => undefined)

    expect({
      architectCallCount: laterAgents.scriptedModelByName.architect.prompts.length,
      journal: await readTaskJournal(taskFolder)
    }).toEqual({ architectCallCount: 0, journal: journalBeforeStep })
  })
  it('gives the session the documents of the last round, not of an earlier one', async () => {
    const scriptedPipelineRun = await openRun({})
    const pipelineRun = await runDesignRounds(
      scriptedPipelineRun,
      scriptedPipelineRun.pipelineRun,
      [
        { designText: FIRST_DESIGN_TEXT, reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED },
        { designText: SECOND_DESIGN_TEXT, reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED }
      ]
    )
    const readingAgents = createScriptedPipelineAgents({
      architect: [createReadGivenDocumentAnswer('design.md'), SAY_DONE]
    })

    await runPipelineWorkStep({
      ...scriptedPipelineRun.stepOptions,
      agentByName: readingAgents.agentByName,
      agentPresetByName: readingAgents.agentPresetByName,
      pipelineRun,
      cyclePreset: scriptedPipelineRun.designCyclePreset
    })

    const promptText = JSON.stringify(readingAgents.scriptedModelByName.architect.prompts[1])
    expect(promptText).toContain(SECOND_DESIGN_TEXT)
    expect(promptText).not.toContain(FIRST_DESIGN_TEXT)
  })
})

describe('runPipelineWorkStep in a cycle after another cycle', () => {
  it('tells the session the result of the work step of the cycle before it', async () => {
    const { scriptedPipelineRun, pipelineRun, laterAgents, laterStepOptions } =
      await runFirstDesignRound(REVIEWER_ANSWERS_WITH_APPROVAL, { developer: [SAY_DONE] })

    await runPipelineWorkStep({
      ...laterStepOptions,
      pipelineRun: startDevelopCycle(pipelineRun),
      cyclePreset: scriptedPipelineRun.developCyclePreset
    })

    expect(
      readSystemMessageContents(laterAgents.scriptedModelByName.developer.prompts[0])
    ).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step of the cycle "design" wrote in its last round.' +
        '\n\n' +
        ROUND_COUNT_LIMIT_TEXT
    )
  })

  it('gives the session the task of the first round of its own cycle', async () => {
    const { scriptedPipelineRun, pipelineRun, laterAgents, laterStepOptions } =
      await runFirstDesignRound(REVIEWER_ANSWERS_WITH_APPROVAL, { developer: [SAY_DONE] })
    const { developCyclePreset } = scriptedPipelineRun

    await runPipelineWorkStep({
      ...laterStepOptions,
      pipelineRun: startDevelopCycle(pipelineRun),
      cyclePreset: developCyclePreset
    })

    expect(laterAgents.scriptedModelByName.developer.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: developCyclePreset.round.steps.work.sessionTask.firstRound
          })
        ]
      })
    )
  })

  it('gives the session the result of the last round of the cycle before it', async () => {
    const scriptedPipelineRun = await openRun({})
    const designedRun = await runDesignRounds(
      scriptedPipelineRun,
      scriptedPipelineRun.pipelineRun,
      [
        { designText: FIRST_DESIGN_TEXT, reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED },
        { designText: SECOND_DESIGN_TEXT, reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL }
      ]
    )
    const readingAgents = createScriptedPipelineAgents({
      developer: [createReadGivenDocumentAnswer('design.md'), SAY_DONE]
    })

    await runPipelineWorkStep({
      ...scriptedPipelineRun.stepOptions,
      agentByName: readingAgents.agentByName,
      agentPresetByName: readingAgents.agentPresetByName,
      pipelineRun: startDevelopCycle(designedRun),
      cyclePreset: scriptedPipelineRun.developCyclePreset
    })

    const promptText = JSON.stringify(readingAgents.scriptedModelByName.developer.prompts[1])
    expect(promptText).toContain(SECOND_DESIGN_TEXT)
    expect(promptText).not.toContain(FIRST_DESIGN_TEXT)
  })

  it('refuses a cycle before it that has no result of its work step', async () => {
    const { pipelineRun, developCyclePreset, stepOptions } = await openRun({
      developer: [SAY_DONE]
    })

    await expect(
      runPipelineWorkStep({
        ...stepOptions,
        pipelineRun: {
          ...pipelineRun,
          cycles: [
            { name: 'design', rounds: [] },
            { name: 'develop', rounds: [] }
          ]
        },
        cyclePreset: developCyclePreset
      })
    ).rejects.toMatchObject({
      code: 'PIPELINE_DOCUMENT_MISSING',
      details: { cycleName: 'design', stepKind: 'work', documentKind: 'design' }
    })
  })
})

import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  ARCHITECT_ANSWERS_WITH_DESIGN,
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_DESIGN,
  FINISH_FINDINGS,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories
} from '@/test-fixtures'

import { reviewArchitectSession } from './review-architect-session.js'
import type { TRound } from './round.types.js'
import { runArchitectSession } from './run-architect-session.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const FILLED_SECTION_TEXT = 'The text of this section.'
const RUN = { runId: 'run-of-the-test', workflowId: 'workflow-of-the-test' }
const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}

const createTemporaryDirectory = useTemporaryDirectories()

type TRoundRunOptions = {
  readonly architectAnswers?: readonly TScriptedAnswer[]
  readonly architectStepLimit?: number
  readonly reviewerAnswers: readonly TScriptedAnswer[]
}

type TRoundRun = {
  readonly round: TRound
  readonly reviewerModel: TScriptedModel
}

async function runRound({
  architectAnswers = ARCHITECT_ANSWERS_WITH_DESIGN,
  architectStepLimit,
  reviewerAnswers
}: TRoundRunOptions): Promise<TRoundRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const workDirectory = join(temporaryDirectory, 'work')
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const roundTask = {
    tasksDirectory: join(temporaryDirectory, 'tasks'),
    taskId: TASK_ID,
    task: TASK_TEXT,
    workDirectory,
    ...RUN,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  }
  const architectSession = await runArchitectSession({
    ...roundTask,
    architect: createScriptedRoundAgent(
      'architect',
      architectAnswers,
      architectStepLimit === undefined ? {} : { agentStepLimit: architectStepLimit }
    ).roundAgent
  })
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const round = await reviewArchitectSession({
    ...roundTask,
    reviewer: reviewer.roundAgent,
    architectSession
  })
  return { round, reviewerModel: reviewer.scriptedModel }
}

describe('reviewArchitectSession', () => {
  it('names the task and the design in the message of the reviewer', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [SAY_DONE] })

    expect(reviewerModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'An architect wrote the given document "design.md" for the task of the given document "task.md". ' +
              'Review the design against the task and the code of the work folder, write your findings and submit your verdict.'
          })
        ]
      })
    )
  })

  it('gives the task of the architect to the reviewer', async () => {
    const { reviewerModel } = await runRound({
      reviewerAnswers: [createReadGivenDocumentAnswer('task.md'), SAY_DONE]
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(TASK_TEXT)
  })

  it('gives the design of the architect to the reviewer', async () => {
    const { reviewerModel } = await runRound({
      reviewerAnswers: [createReadGivenDocumentAnswer('design.md'), SAY_DONE]
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(FILLED_SECTION_TEXT)
  })

  it('runs the reviewer in the work folder of the architect', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [READ_NOTES, SAY_DONE] })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('ends with the verdict that the reviewer submits', async () => {
    const { round } = await runRound({ reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED })

    expect(round.outcome).toBe('changes-required')
  })

  it('ends not finished when the reviewer submits no verdict', async () => {
    const { round } = await runRound({ reviewerAnswers: [SAY_DONE] })

    expect(round.outcome).toBe('not-finished')
  })

  it('names the sessions of the round in their order', async () => {
    const { round } = await runRound({ reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL })

    expect(round.sessions.map(({ role, sessionPath }) => ({ role, sessionPath }))).toEqual([
      { role: 'architect', sessionPath: 'sessions/001-architect' },
      { role: 'reviewer', sessionPath: 'sessions/002-reviewer' }
    ])
  })

  it('does not start the reviewer when the architect finished no design', async () => {
    const { reviewerModel } = await runRound({
      architectAnswers: [SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('ends not finished with the session of the architect alone when it finished no design', async () => {
    const { round } = await runRound({
      architectAnswers: [SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect({
      outcome: round.outcome,
      roles: round.sessions.map((session) => session.role)
    }).toEqual({ outcome: 'not-finished', roles: ['architect'] })
  })

  it('does not start the reviewer when the step limit stopped the architect after its design', async () => {
    const { reviewerModel } = await runRound({
      architectStepLimit: 2,
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(reviewerModel.prompts).toHaveLength(0)
  })
})

const FIRST_DESIGN_TEXT = 'The design of the first round.'
const SECOND_DESIGN_TEXT = 'The design of the second round.'
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const FIRST_REVIEWER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('findings', FIRST_FINDINGS_TEXT),
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

function createArchitectAnswers(designText: string): readonly TScriptedAnswer[] {
  return [createWriteDocumentAnswer('design', designText), FINISH_DESIGN, SAY_DONE]
}

type TLaterReviewOptions = {
  readonly reviewerAnswers: readonly TScriptedAnswer[]
  readonly firstReviewerAnswers?: readonly TScriptedAnswer[]
}

type TLaterReview = {
  readonly reviewerModel: TScriptedModel
  readonly runLaterReview: () => Promise<TRound>
}

async function prepareLaterReview({
  reviewerAnswers,
  firstReviewerAnswers = FIRST_REVIEWER_ANSWERS
}: TLaterReviewOptions): Promise<TLaterReview> {
  const roundTask = {
    tasksDirectory: join(await createTemporaryDirectory(), 'tasks'),
    taskId: TASK_ID,
    task: TASK_TEXT,
    ...RUN,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  }
  const previousRound = await reviewArchitectSession({
    ...roundTask,
    reviewer: createScriptedRoundAgent('reviewer', firstReviewerAnswers).roundAgent,
    architectSession: await runArchitectSession({
      ...roundTask,
      architect: createScriptedRoundAgent('architect', createArchitectAnswers(FIRST_DESIGN_TEXT))
        .roundAgent
    })
  })
  const architectSession = await runArchitectSession({
    ...roundTask,
    architect: createScriptedRoundAgent('architect', createArchitectAnswers(SECOND_DESIGN_TEXT))
      .roundAgent
  })
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  return {
    reviewerModel: reviewer.scriptedModel,
    runLaterReview: () =>
      reviewArchitectSession({
        ...roundTask,
        reviewer: reviewer.roundAgent,
        architectSession,
        previousRound
      })
  }
}

describe('reviewArchitectSession after a round that required changes', () => {
  it('names the findings of the previous round in the message of the reviewer', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [SAY_DONE]
    })

    await runLaterReview()

    expect(reviewerModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'An architect wrote the given document "design.md" for the task of the given document "task.md". ' +
              'The given document "findings.md" has the findings of the previous review: check that each is resolved. ' +
              'Review the design against the task and the code of the work folder, write your findings and submit your verdict.'
          })
        ]
      })
    )
  })

  it('gives the findings of the previous round to the reviewer', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [createReadGivenDocumentAnswer('findings.md'), SAY_DONE]
    })

    await runLaterReview()

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the design of this round to the reviewer, not the design of the previous round', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [createReadGivenDocumentAnswer('design.md'), SAY_DONE]
    })

    await runLaterReview()

    const promptText = JSON.stringify(reviewerModel.prompts[1])
    expect(promptText).toContain(SECOND_DESIGN_TEXT)
    expect(promptText).not.toContain(FIRST_DESIGN_TEXT)
  })

  it('tells the reviewer what the given design and the given findings of the previous round are', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [SAY_DONE]
    })

    await runLaterReview()

    expect(reviewerModel.prompts[0]).toContainEqual({
      role: 'system',
      content:
        GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step wrote in this round.' +
        '\n- /given-documents/findings.md: The findings that the review step wrote in the previous round.'
    })
  })

  it('refuses a previous round in which the reviewer finished no findings', async () => {
    const { runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [SAY_DONE],
      firstReviewerAnswers: [SAY_DONE]
    })

    await expect(runLaterReview()).rejects.toMatchObject({
      code: 'ROUND_DOCUMENT_MISSING',
      details: { role: 'reviewer', documentKind: 'findings' }
    })
  })
})

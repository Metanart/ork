import { access, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { openTaskFolder, readTaskJournal, type TTaskJournalRecord } from '@/tasks'
import {
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_FINDINGS,
  FINISH_HANDOVER,
  FINISH_REPORT,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories,
  WRITE_FINDINGS,
  WRITE_HANDOVER
} from '@/test-fixtures'

import { reviewDeveloperSession } from './review-developer-session.js'
import type { TRound } from './round.types.js'
import { runDeveloperSession } from './run-developer-session.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const FILLED_SECTION_TEXT = 'The text of this section.'
const DESIGN_TEXT = 'The approved design of parseDuration.'
const RUN = { runId: 'run-of-the-test', workflowId: 'workflow-of-the-test' }
const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'
const READ_GIVEN_TASK: TScriptedAnswer = {
  toolCalls: [
    { toolName: 'mastra_workspace_read_file', input: { path: '/given-documents/task.md' } }
  ]
}
const READ_GIVEN_REPORT: TScriptedAnswer = {
  toolCalls: [
    { toolName: 'mastra_workspace_read_file', input: { path: '/given-documents/report.md' } }
  ]
}
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}

const createTemporaryDirectory = useTemporaryDirectories()

type TRoundRunOptions = {
  readonly developerAnswers?: readonly TScriptedAnswer[]
  readonly developerStepLimit?: number
  readonly reviewerAnswers: readonly TScriptedAnswer[]
  readonly hasDesign?: boolean
}

type TRoundRun = {
  readonly round: TRound
  readonly reviewerModel: TScriptedModel
  readonly taskDirectory: string
  readonly journal: readonly TTaskJournalRecord[]
}

async function writeDesign(directory: string): Promise<string> {
  const designPath = join(directory, 'design.md')
  await writeFile(designPath, DESIGN_TEXT)
  return designPath
}

async function runRound({
  developerAnswers = DEVELOPER_ANSWERS_WITH_REPORT,
  developerStepLimit,
  reviewerAnswers,
  hasDesign = false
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
  const developerSession = await runDeveloperSession({
    ...roundTask,
    developer: createScriptedRoundAgent(
      'developer',
      developerAnswers,
      developerStepLimit === undefined ? {} : { agentStepLimit: developerStepLimit }
    ).roundAgent
  })
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const round = await reviewDeveloperSession({
    ...roundTask,
    ...(hasDesign ? { designPath: await writeDesign(temporaryDirectory) } : {}),
    reviewer: reviewer.roundAgent,
    developerSession
  })
  const taskFolder = await openTaskFolder(roundTask)
  return {
    round,
    reviewerModel: reviewer.scriptedModel,
    taskDirectory: taskFolder.taskDirectory,
    journal: await readTaskJournal(taskFolder)
  }
}

async function isThere(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

describe('reviewDeveloperSession', () => {
  it('names the task and the report in the message of the reviewer', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [SAY_DONE] })

    expect(reviewerModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'A developer did the task of the given document "task.md" and wrote the given document "report.md" about the work. ' +
              'Review the work against the task, write your findings and submit your verdict.'
          })
        ]
      })
    )
  })

  it('gives the task of the developer to the reviewer', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [READ_GIVEN_TASK, SAY_DONE] })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(TASK_TEXT)
  })

  it('gives the report of the developer to the reviewer', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [READ_GIVEN_REPORT, SAY_DONE] })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(FILLED_SECTION_TEXT)
  })

  it('tells the reviewer what the given task and the given report are', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [SAY_DONE] })

    expect(reviewerModel.prompts[0]).toContainEqual({
      role: 'system',
      content:
        GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/report.md: The report that the work step wrote in this round.'
    })
  })

  it('runs the reviewer in the work folder of the developer', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [READ_NOTES, SAY_DONE] })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('ends approved when the reviewer approves the work', async () => {
    const { round } = await runRound({ reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL })

    expect(round.outcome).toBe('approved')
  })

  it('ends with changes required when the reviewer requires them', async () => {
    const { round } = await runRound({
      reviewerAnswers: [WRITE_FINDINGS, FINISH_FINDINGS, SUBMIT_CHANGES_REQUIRED, SAY_DONE]
    })

    expect(round.outcome).toBe('changes-required')
  })

  it('ends not finished when the reviewer submits no verdict', async () => {
    const { round } = await runRound({ reviewerAnswers: [SAY_DONE] })

    expect(round.outcome).toBe('not-finished')
  })

  it('names the sessions of the round in their order', async () => {
    const { round } = await runRound({ reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL })

    expect(round.sessions.map(({ role, sessionPath }) => ({ role, sessionPath }))).toEqual([
      { role: 'developer', sessionPath: 'sessions/001-developer' },
      { role: 'reviewer', sessionPath: 'sessions/002-reviewer' }
    ])
  })

  it('tells how the session of the reviewer went', async () => {
    const { round } = await runRound({ reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL })

    expect(round.sessions[1]).toMatchObject({
      endReason: 'agent-ended',
      finishedDocuments: [
        { kind: 'findings', path: 'sessions/002-reviewer/documents/findings.md' }
      ],
      verdict: 'approved',
      agentStepCount: 4
    })
  })

  it('records the session of the reviewer in the journal of the task', async () => {
    const { journal } = await runRound({ reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL })

    expect(journal.slice(2)).toMatchObject([
      { type: 'session-started', number: 2, ...RUN, agentId: 'reviewer', role: 'reviewer' },
      { type: 'session-finished', number: 2, status: 'agent-ended' }
    ])
  })

  it('does not start the reviewer when the developer finished no report', async () => {
    const { reviewerModel } = await runRound({
      developerAnswers: [SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('does not start the reviewer when the developer finished only the handover', async () => {
    const { reviewerModel } = await runRound({
      developerAnswers: [WRITE_HANDOVER, FINISH_HANDOVER, SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('opens no session of the reviewer when the developer finished no report', async () => {
    const { taskDirectory, journal } = await runRound({
      developerAnswers: [SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect({
      hasReviewerFolder: await isThere(join(taskDirectory, 'sessions', '002-reviewer')),
      journalRecordCount: journal.length
    }).toEqual({ hasReviewerFolder: false, journalRecordCount: 2 })
  })

  it('ends not finished when the step limit stopped the developer after its report', async () => {
    const { round } = await runRound({
      developerStepLimit: 2,
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(round).toMatchObject({
      outcome: 'not-finished',
      sessions: [
        {
          role: 'developer',
          endReason: 'agent-step-limit',
          finishedDocuments: [{ kind: 'report' }]
        }
      ]
    })
  })

  it('names the session of the developer alone when the step limit stopped it', async () => {
    const { round } = await runRound({
      developerStepLimit: 2,
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(round.sessions).toHaveLength(1)
  })

  it('does not start the reviewer when the step limit stopped the developer', async () => {
    const { reviewerModel } = await runRound({
      developerStepLimit: 2,
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('starts the reviewer when the developer ends its session at the step limit', async () => {
    const { round } = await runRound({
      developerStepLimit: 3,
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect(round.outcome).toBe('approved')
  })

  it('ends not finished with the session of the developer alone when it finished no report', async () => {
    const { round } = await runRound({
      developerAnswers: [SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    expect({
      outcome: round.outcome,
      roles: round.sessions.map((session) => session.role)
    }).toEqual({ outcome: 'not-finished', roles: ['developer'] })
  })
})

describe('reviewDeveloperSession with an approved design', () => {
  it('names the design in the message of the reviewer', async () => {
    const { reviewerModel } = await runRound({ reviewerAnswers: [SAY_DONE], hasDesign: true })

    expect(reviewerModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'A developer did the task of the given document "task.md" and wrote the given document "report.md" about the work. ' +
              'The approved design for the task is in the given document "design.md". ' +
              'Review the work against the task and the design, write your findings and submit your verdict.'
          })
        ]
      })
    )
  })

  it('gives the design to the reviewer', async () => {
    const { reviewerModel } = await runRound({
      reviewerAnswers: [createReadGivenDocumentAnswer('design.md'), SAY_DONE],
      hasDesign: true
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(DESIGN_TEXT)
  })

  it('gives the report of the developer to the reviewer together with the design', async () => {
    const { reviewerModel } = await runRound({
      reviewerAnswers: [READ_GIVEN_REPORT, SAY_DONE],
      hasDesign: true
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(FILLED_SECTION_TEXT)
  })
})

const FIRST_REPORT_TEXT = 'The report of the first round.'
const SECOND_REPORT_TEXT = 'The report of the second round.'
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const FIRST_REVIEWER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('findings', FIRST_FINDINGS_TEXT),
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

function createDeveloperAnswers(reportText: string): readonly TScriptedAnswer[] {
  return [createWriteDocumentAnswer('report', reportText), FINISH_REPORT, SAY_DONE]
}

type TLaterReviewOptions = {
  readonly reviewerAnswers: readonly TScriptedAnswer[]
  readonly firstReviewerAnswers?: readonly TScriptedAnswer[]
  readonly hasDesign?: boolean
}

type TLaterReview = {
  readonly reviewerModel: TScriptedModel
  readonly runLaterReview: () => Promise<TRound>
}

async function prepareLaterReview({
  reviewerAnswers,
  firstReviewerAnswers = FIRST_REVIEWER_ANSWERS,
  hasDesign = false
}: TLaterReviewOptions): Promise<TLaterReview> {
  const temporaryDirectory = await createTemporaryDirectory()
  const roundTask = {
    tasksDirectory: join(temporaryDirectory, 'tasks'),
    taskId: TASK_ID,
    task: TASK_TEXT,
    ...RUN,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  }
  const previousRound = await reviewDeveloperSession({
    ...roundTask,
    reviewer: createScriptedRoundAgent('reviewer', firstReviewerAnswers).roundAgent,
    developerSession: await runDeveloperSession({
      ...roundTask,
      developer: createScriptedRoundAgent('developer', createDeveloperAnswers(FIRST_REPORT_TEXT))
        .roundAgent
    })
  })
  const developerSession = await runDeveloperSession({
    ...roundTask,
    developer: createScriptedRoundAgent('developer', createDeveloperAnswers(SECOND_REPORT_TEXT))
      .roundAgent
  })
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const design = hasDesign ? { designPath: await writeDesign(temporaryDirectory) } : {}
  return {
    reviewerModel: reviewer.scriptedModel,
    runLaterReview: () =>
      reviewDeveloperSession({
        ...roundTask,
        ...design,
        reviewer: reviewer.roundAgent,
        developerSession,
        previousRound
      })
  }
}

describe('reviewDeveloperSession after a round that required changes', () => {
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
              'A developer did the task of the given document "task.md" and wrote the given document "report.md" about the work. ' +
              'The given document "findings.md" has the findings of the previous review: check that each is resolved. ' +
              'Review the work against the task, write your findings and submit your verdict.'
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

  it('gives the report of this round to the reviewer, not the report of the previous round', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [createReadGivenDocumentAnswer('report.md'), SAY_DONE]
    })

    await runLaterReview()

    const promptText = JSON.stringify(reviewerModel.prompts[1])
    expect(promptText).toContain(SECOND_REPORT_TEXT)
    expect(promptText).not.toContain(FIRST_REPORT_TEXT)
  })

  it('names the sessions of this round alone', async () => {
    const { runLaterReview } = await prepareLaterReview({
      reviewerAnswers: REVIEWER_ANSWERS_WITH_APPROVAL
    })

    const round = await runLaterReview()

    expect(round.sessions.map((session) => session.sessionPath)).toEqual([
      'sessions/003-developer',
      'sessions/004-reviewer'
    ])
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

  it('does not start the reviewer for a previous round that it refuses', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [SAY_DONE],
      firstReviewerAnswers: [SAY_DONE]
    })

    await runLaterReview().catch(() => undefined)

    expect(reviewerModel.prompts).toHaveLength(0)
  })
})

describe('reviewDeveloperSession with an approved design after a round that required changes', () => {
  it('names the design and the findings of the previous round in the message of the reviewer', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [SAY_DONE],
      hasDesign: true
    })

    await runLaterReview()

    expect(reviewerModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'A developer did the task of the given document "task.md" and wrote the given document "report.md" about the work. ' +
              'The approved design for the task is in the given document "design.md". ' +
              'The given document "findings.md" has the findings of the previous review: check that each is resolved. ' +
              'Review the work against the task and the design, write your findings and submit your verdict.'
          })
        ]
      })
    )
  })

  it('gives the findings of the previous round to the reviewer together with the design', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [createReadGivenDocumentAnswer('findings.md'), SAY_DONE],
      hasDesign: true
    })

    await runLaterReview()

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('tells the reviewer what the given design and the given findings of the previous round are', async () => {
    const { reviewerModel, runLaterReview } = await prepareLaterReview({
      reviewerAnswers: [SAY_DONE],
      hasDesign: true
    })

    await runLaterReview()

    expect(reviewerModel.prompts[0]).toContainEqual({
      role: 'system',
      content:
        GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step of the cycle "design" wrote in its last round.' +
        '\n- /given-documents/report.md: The report that the work step wrote in this round.' +
        '\n- /given-documents/findings.md: The findings that the review step wrote in the previous round.'
    })
  })
})

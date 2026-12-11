import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { openTaskFolder, readTaskJournal, type TTaskJournalRecord } from '@/tasks'
import {
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FILLED_REPORT_TEXT,
  FINISH_FINDINGS,
  FINISH_HANDOVER,
  FINISH_REPORT,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedModel,
  type TScriptedRoundAgentOptions,
  useTemporaryDirectories,
  WRITE_HANDOVER
} from '@/test-fixtures'

import { reviewDeveloperSession } from './review-developer-session.js'
import type { TRoundSession } from './round.types.js'
import { runDeveloperSession } from './run-developer-session.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const CREATED_TEXT = 'Created by the developer.'
const DESIGN_TEXT = 'The approved design of parseDuration.'
const RUN_ID = 'run-of-the-test'
const WORKFLOW_ID = 'workflow-of-the-test'
const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'
const READ_TASK: TScriptedAnswer = {
  toolCalls: [
    { toolName: 'mastra_workspace_read_file', input: { path: '/given-documents/task.md' } }
  ]
}
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const CREATE_WORK_FILE: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: 'mastra_workspace_write_file',
      input: { path: '/work/created.txt', content: CREATED_TEXT }
    }
  ]
}

const createTemporaryDirectory = useTemporaryDirectories()

type TRun = {
  readonly session: TRoundSession
  readonly scriptedModel: TScriptedModel
  readonly taskDirectory: string
  readonly journal: readonly TTaskJournalRecord[]
}

type TRunOptions = TScriptedRoundAgentOptions & {
  readonly answers: readonly TScriptedAnswer[]
  readonly hasWorkDirectory?: boolean
  readonly hasDesign?: boolean
}

async function writeDesign(directory: string): Promise<string> {
  const designPath = join(directory, 'design.md')
  await writeFile(designPath, DESIGN_TEXT)
  return designPath
}

async function runSession({
  answers,
  hasWorkDirectory = false,
  hasDesign = false,
  ...agentOptions
}: TRunOptions): Promise<TRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const workDirectory = join(temporaryDirectory, 'work')
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const { roundAgent, scriptedModel } = createScriptedRoundAgent('developer', answers, agentOptions)
  const session = await runDeveloperSession({
    tasksDirectory,
    taskId: TASK_ID,
    task: TASK_TEXT,
    ...(hasWorkDirectory ? { workDirectory } : {}),
    runId: RUN_ID,
    workflowId: WORKFLOW_ID,
    developer: roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    ...(hasDesign ? { designPath: await writeDesign(temporaryDirectory) } : {})
  })
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
  return {
    session,
    scriptedModel,
    taskDirectory: taskFolder.taskDirectory,
    journal: await readTaskJournal(taskFolder)
  }
}

describe('runDeveloperSession', () => {
  it('names the document of the task in the message of the developer', async () => {
    const { scriptedModel } = await runSession({ answers: [SAY_DONE] })

    expect(scriptedModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: 'Your task is in the given document "task.md". Read it and do the task.'
          })
        ]
      })
    )
  })

  it('gives the task to the developer as a given document', async () => {
    const { scriptedModel } = await runSession({ answers: [READ_TASK, SAY_DONE] })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(TASK_TEXT)
  })

  it('runs the developer in the work folder that was given', async () => {
    const { scriptedModel } = await runSession({
      answers: [READ_NOTES, SAY_DONE],
      hasWorkDirectory: true
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('runs the developer in the work folder of the task when none was given', async () => {
    const { taskDirectory } = await runSession({ answers: [CREATE_WORK_FILE, SAY_DONE] })

    expect(await readFile(join(taskDirectory, 'work', 'created.txt'), 'utf8')).toBe(CREATED_TEXT)
  })

  it('keeps the documents of the developer in the folder of the task', async () => {
    const { taskDirectory } = await runSession({ answers: DEVELOPER_ANSWERS_WITH_REPORT })

    expect(
      await readFile(
        join(taskDirectory, 'sessions', '001-developer', 'documents', 'report.md'),
        'utf8'
      )
    ).toBe(FILLED_REPORT_TEXT)
  })

  it('names the finished documents with their paths in the folder of the task', async () => {
    const { session } = await runSession({ answers: DEVELOPER_ANSWERS_WITH_REPORT })

    expect(session.finishedDocuments).toEqual([
      { kind: 'report', path: 'sessions/001-developer/documents/report.md' }
    ])
  })

  it('names no finished document when the developer finished none', async () => {
    const { session } = await runSession({ answers: [SAY_DONE] })

    expect(session.finishedDocuments).toEqual([])
  })

  it('tells how the session of the developer went', async () => {
    const { session } = await runSession({ answers: DEVELOPER_ANSWERS_WITH_REPORT })

    expect(session).toMatchObject({
      role: 'developer',
      sessionPath: 'sessions/001-developer',
      endReason: 'agent-ended',
      verdict: null,
      agentStepCount: 3,
      inputTokenCount: 36,
      outputTokenCount: 15,
      cachedInputTokenCount: 0,
      totalTokenCount: 51
    })
  })

  it('tells that the step limit ended the session of the developer', async () => {
    const { session } = await runSession({
      answers: [READ_TASK, READ_TASK, READ_TASK],
      agentStepLimit: 2
    })

    expect(session.endReason).toBe('agent-step-limit')
  })

  it('records in the journal of the task that the step limit ended the session', async () => {
    const { journal } = await runSession({
      answers: [READ_TASK, READ_TASK, READ_TASK],
      agentStepLimit: 2
    })

    expect(journal[1]).toMatchObject({ type: 'session-finished', status: 'agent-step-limit' })
  })

  it('records in the journal of the task that the same steps in a row ended the session', async () => {
    const { journal } = await runSession({ answers: [READ_TASK, READ_TASK, READ_TASK] })

    expect(journal[1]).toMatchObject({
      type: 'session-finished',
      status: 'repeated-agent-step-limit'
    })
  })

  it('records the start of the session in the journal of the task', async () => {
    const { journal } = await runSession({ answers: [SAY_DONE] })

    expect(journal[0]).toMatchObject({
      type: 'session-started',
      number: 1,
      runId: RUN_ID,
      workflowId: WORKFLOW_ID,
      agentId: 'developer',
      role: 'developer',
      sessionPath: 'sessions/001-developer'
    })
  })

  it('records the tokens that the model reports in the journal of the task', async () => {
    const { journal } = await runSession({
      answers: [SAY_DONE, SAY_DONE],
      usage: { inputTokens: 12, outputTokens: 5, totalTokens: 20, cachedInputTokens: 8 }
    })

    expect(journal[1]).toMatchObject({
      usage: { inputTokens: 12, outputTokens: 5, cachedInputTokens: 8, totalTokens: 20 }
    })
  })

  it('records the end of the session in the journal of the task', async () => {
    const { journal } = await runSession({ answers: DEVELOPER_ANSWERS_WITH_REPORT })

    expect(journal[1]).toMatchObject({
      type: 'session-finished',
      number: 1,
      status: 'agent-ended',
      contractFiles: [{ kind: 'report', path: 'sessions/001-developer/documents/report.md' }],
      usage: { inputTokens: 36, outputTokens: 15, cachedInputTokens: 0, totalTokens: 51 }
    })
  })
})

describe('runDeveloperSession with an approved design', () => {
  it('names the task and the design in the message of the developer', async () => {
    const { scriptedModel } = await runSession({ answers: [SAY_DONE], hasDesign: true })

    expect(scriptedModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'Your task is in the given document "task.md". ' +
              'The approved design for the task is in the given document "design.md". ' +
              'Read them and do the task according to the design.'
          })
        ]
      })
    )
  })

  it('gives the design to the developer', async () => {
    const { scriptedModel } = await runSession({
      answers: [createReadGivenDocumentAnswer('design.md'), SAY_DONE],
      hasDesign: true
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(DESIGN_TEXT)
  })

  it('gives the task to the developer together with the design', async () => {
    const { scriptedModel } = await runSession({ answers: [READ_TASK, SAY_DONE], hasDesign: true })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(TASK_TEXT)
  })

  it('tells the developer what the given task and the given design are', async () => {
    const { scriptedModel } = await runSession({ answers: [SAY_DONE], hasDesign: true })

    expect(scriptedModel.prompts[0]).toContainEqual({
      role: 'system',
      content:
        GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step of the cycle "design" wrote in its last round.'
    })
  })
})

const FIRST_REPORT_TEXT = 'The report of the first round.'
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const FIRST_DEVELOPER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('report', FIRST_REPORT_TEXT),
  FINISH_REPORT,
  SAY_DONE
]
const FIRST_REVIEWER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('findings', FIRST_FINDINGS_TEXT),
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

type TLaterSessionOptions = {
  readonly answers: readonly TScriptedAnswer[]
  readonly firstDeveloperAnswers?: readonly TScriptedAnswer[]
  readonly firstReviewerAnswers?: readonly TScriptedAnswer[]
  readonly hasDesign?: boolean
}

type TLaterSession = {
  readonly scriptedModel: TScriptedModel
  readonly readJournal: () => Promise<readonly TTaskJournalRecord[]>
  readonly runLaterSession: () => Promise<TRoundSession>
}

async function prepareLaterSession({
  answers,
  firstDeveloperAnswers = FIRST_DEVELOPER_ANSWERS,
  firstReviewerAnswers = FIRST_REVIEWER_ANSWERS,
  hasDesign = false
}: TLaterSessionOptions): Promise<TLaterSession> {
  const temporaryDirectory = await createTemporaryDirectory()
  const roundTask = {
    tasksDirectory: join(temporaryDirectory, 'tasks'),
    taskId: TASK_ID,
    task: TASK_TEXT,
    runId: RUN_ID,
    workflowId: WORKFLOW_ID,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  }
  const developerSession = await runDeveloperSession({
    ...roundTask,
    developer: createScriptedRoundAgent('developer', firstDeveloperAnswers).roundAgent
  })
  const previousRound = await reviewDeveloperSession({
    ...roundTask,
    reviewer: createScriptedRoundAgent('reviewer', firstReviewerAnswers).roundAgent,
    developerSession
  })
  const { roundAgent, scriptedModel } = createScriptedRoundAgent('developer', answers)
  const design = hasDesign ? { designPath: await writeDesign(temporaryDirectory) } : {}
  return {
    scriptedModel,
    readJournal: async () => readTaskJournal(await openTaskFolder(roundTask)),
    runLaterSession: () =>
      runDeveloperSession({ ...roundTask, ...design, developer: roundAgent, previousRound })
  }
}

describe('runDeveloperSession after a round that required changes', () => {
  it('names the documents of the previous round in the message of the developer', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({ answers: [SAY_DONE] })

    await runLaterSession()

    expect(scriptedModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'Your task is in the given document "task.md". ' +
              'A developer worked on it before and wrote the given document "report.md". ' +
              'A reviewer found problems in that work: they are in the given document "findings.md". ' +
              'Fix the problems and write your report.'
          })
        ]
      })
    )
  })

  it('gives the task to the developer again', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [READ_TASK, SAY_DONE]
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(TASK_TEXT)
  })

  it('gives the report of the previous round to the developer', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [createReadGivenDocumentAnswer('report.md'), SAY_DONE]
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(FIRST_REPORT_TEXT)
  })

  it('gives the findings of the previous round to the developer', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [createReadGivenDocumentAnswer('findings.md'), SAY_DONE]
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('tells the developer what the given documents of the previous round are', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({ answers: [SAY_DONE] })

    await runLaterSession()

    expect(scriptedModel.prompts[0]).toContainEqual({
      role: 'system',
      content:
        GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/report.md: The report that the work step wrote in the previous round.' +
        '\n- /given-documents/findings.md: The findings that the review step wrote in the previous round.'
    })
  })

  it('opens the next session of the task for the developer', async () => {
    const { runLaterSession } = await prepareLaterSession({ answers: [SAY_DONE] })

    const session = await runLaterSession()

    expect(session.sessionPath).toBe('sessions/003-developer')
  })

  it('refuses a previous round in which the reviewer finished no findings', async () => {
    const { runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      firstReviewerAnswers: [SAY_DONE]
    })

    await expect(runLaterSession()).rejects.toMatchObject({
      code: 'ROUND_DOCUMENT_MISSING',
      details: { role: 'reviewer', documentKind: 'findings' }
    })
  })

  it('refuses a previous round in which the reviewer finished only the handover', async () => {
    const { runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      firstReviewerAnswers: [WRITE_HANDOVER, FINISH_HANDOVER, SAY_DONE]
    })

    await expect(runLaterSession()).rejects.toMatchObject({
      code: 'ROUND_DOCUMENT_MISSING',
      details: { role: 'reviewer', documentKind: 'findings' }
    })
  })

  it('refuses a previous round in which the developer finished no report', async () => {
    const { runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      firstDeveloperAnswers: [SAY_DONE]
    })

    await expect(runLaterSession()).rejects.toMatchObject({
      code: 'ROUND_DOCUMENT_MISSING',
      details: { role: 'developer', documentKind: 'report' }
    })
  })

  it('starts no session for a previous round that it refuses', async () => {
    const { scriptedModel, readJournal, runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      firstReviewerAnswers: [SAY_DONE]
    })

    await runLaterSession().catch(() => undefined)

    expect({
      developerCallCount: scriptedModel.prompts.length,
      journalRecordCount: (await readJournal()).length
    }).toEqual({ developerCallCount: 0, journalRecordCount: 4 })
  })
})

describe('runDeveloperSession with an approved design after a round that required changes', () => {
  it('names the documents of the previous round and the design in the message of the developer', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      hasDesign: true
    })

    await runLaterSession()

    expect(scriptedModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text:
              'Your task is in the given document "task.md". ' +
              'A developer worked on it before and wrote the given document "report.md". ' +
              'A reviewer found problems in that work: they are in the given document "findings.md". ' +
              'The approved design for the task is in the given document "design.md". ' +
              'Fix the problems according to the design and write your report.'
          })
        ]
      })
    )
  })

  it('gives the design to the developer again', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [createReadGivenDocumentAnswer('design.md'), SAY_DONE],
      hasDesign: true
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(DESIGN_TEXT)
  })

  it('gives the findings of the previous round to the developer together with the design', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [createReadGivenDocumentAnswer('findings.md'), SAY_DONE],
      hasDesign: true
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(FIRST_FINDINGS_TEXT)
  })
})

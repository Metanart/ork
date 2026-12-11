import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { openTaskFolder, readTaskJournal, type TTaskJournalRecord } from '@/tasks'
import {
  createScriptedRoundAgent,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FILLED_REPORT_TEXT,
  SAY_DONE,
  type TScriptedAnswer,
  type TScriptedModel,
  type TScriptedRoundAgentOptions,
  useTemporaryDirectories
} from '@/test-fixtures'

import type { TRoundSession } from './round.types.js'
import { runDeveloperSession } from './run-developer-session.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const CREATED_TEXT = 'Created by the developer.'
const RUN_ID = 'run-of-the-test'
const WORKFLOW_ID = 'workflow-of-the-test'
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
}

async function runSession({
  answers,
  hasWorkDirectory = false,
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
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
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

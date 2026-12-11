import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { openTaskFolder, readTaskJournal, type TTaskJournalRecord } from '@/tasks'
import {
  ARCHITECT_ANSWERS_WITH_DESIGN,
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_DESIGN,
  FINISH_FINDINGS,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories
} from '@/test-fixtures'

import { reviewArchitectSession } from './review-architect-session.js'
import type { TRoundSession } from './round.types.js'
import { runArchitectSession } from './run-architect-session.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const RUN = { runId: 'run-of-the-test', workflowId: 'workflow-of-the-test' }
const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'
const READ_TASK = createReadGivenDocumentAnswer('task.md')
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const WRITE_WORK_FILE: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: 'mastra_workspace_write_file',
      input: { path: '/work/created.txt', content: 'Created by the architect.' }
    }
  ]
}

const createTemporaryDirectory = useTemporaryDirectories()

type TRun = {
  readonly session: TRoundSession
  readonly scriptedModel: TScriptedModel
  readonly workDirectory: string
}

async function runSession(answers: readonly TScriptedAnswer[]): Promise<TRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const workDirectory = join(temporaryDirectory, 'work')
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const { roundAgent, scriptedModel } = createScriptedRoundAgent('architect', answers)
  const session = await runArchitectSession({
    tasksDirectory: join(temporaryDirectory, 'tasks'),
    taskId: TASK_ID,
    task: TASK_TEXT,
    workDirectory,
    ...RUN,
    architect: roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  return { session, scriptedModel, workDirectory }
}

describe('runArchitectSession', () => {
  it('names the document of the task in the message of the architect', async () => {
    const { scriptedModel } = await runSession([SAY_DONE])

    expect(scriptedModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [
          expect.objectContaining({
            type: 'text',
            text: 'Your task is in the given document "task.md". Read it and write the design for it.'
          })
        ]
      })
    )
  })

  it('gives the task to the architect as a given document', async () => {
    const { scriptedModel } = await runSession([READ_TASK, SAY_DONE])

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(TASK_TEXT)
  })

  it('runs the architect in the work folder that was given', async () => {
    const { scriptedModel } = await runSession([READ_NOTES, SAY_DONE])

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('leaves the work folder unchanged when the architect writes into it', async () => {
    const { workDirectory } = await runSession([WRITE_WORK_FILE, SAY_DONE])

    expect(await readdir(workDirectory)).toEqual(['notes.txt'])
  })

  it('tells how the session of the architect went', async () => {
    const { session } = await runSession(ARCHITECT_ANSWERS_WITH_DESIGN)

    expect(session).toMatchObject({
      role: 'architect',
      sessionPath: 'sessions/001-architect',
      endReason: 'agent-ended',
      finishedDocuments: [{ kind: 'design', path: 'sessions/001-architect/documents/design.md' }],
      verdict: null
    })
  })
})

const FIRST_DESIGN_TEXT = 'The design of the first round.'
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const FIRST_ARCHITECT_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('design', FIRST_DESIGN_TEXT),
  FINISH_DESIGN,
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
  readonly firstArchitectAnswers?: readonly TScriptedAnswer[]
  readonly firstReviewerAnswers?: readonly TScriptedAnswer[]
}

type TLaterSession = {
  readonly scriptedModel: TScriptedModel
  readonly readJournal: () => Promise<readonly TTaskJournalRecord[]>
  readonly runLaterSession: () => Promise<TRoundSession>
}

async function prepareLaterSession({
  answers,
  firstArchitectAnswers = FIRST_ARCHITECT_ANSWERS,
  firstReviewerAnswers = FIRST_REVIEWER_ANSWERS
}: TLaterSessionOptions): Promise<TLaterSession> {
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
      architect: createScriptedRoundAgent('architect', firstArchitectAnswers).roundAgent
    })
  })
  const { roundAgent, scriptedModel } = createScriptedRoundAgent('architect', answers)
  return {
    scriptedModel,
    readJournal: async () => readTaskJournal(await openTaskFolder(roundTask)),
    runLaterSession: () =>
      runArchitectSession({ ...roundTask, architect: roundAgent, previousRound })
  }
}

describe('runArchitectSession after a round that required changes', () => {
  it('names the documents of the previous round in the message of the architect', async () => {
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
              'An architect wrote a design for it before: it is in the given document "design.md". ' +
              'A reviewer found problems in that design: they are in the given document "findings.md". ' +
              'Fix the problems and write the design again.'
          })
        ]
      })
    )
  })

  it('gives the design of the previous round to the architect', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [createReadGivenDocumentAnswer('design.md'), SAY_DONE]
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(FIRST_DESIGN_TEXT)
  })

  it('gives the findings of the previous round to the architect', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({
      answers: [createReadGivenDocumentAnswer('findings.md'), SAY_DONE]
    })

    await runLaterSession()

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('tells the architect what the given documents of the previous round are', async () => {
    const { scriptedModel, runLaterSession } = await prepareLaterSession({ answers: [SAY_DONE] })

    await runLaterSession()

    expect(scriptedModel.prompts[0]).toContainEqual({
      role: 'system',
      content:
        GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: The task.' +
        '\n- /given-documents/design.md: The design that the work step wrote in the previous round.' +
        '\n- /given-documents/findings.md: The findings that the review step wrote in the previous round.'
    })
  })

  it('opens the next session of the task for the architect', async () => {
    const { runLaterSession } = await prepareLaterSession({ answers: [SAY_DONE] })

    const session = await runLaterSession()

    expect(session.sessionPath).toBe('sessions/003-architect')
  })

  it('refuses a previous round in which the architect finished no design', async () => {
    const { runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      firstArchitectAnswers: [SAY_DONE]
    })

    await expect(runLaterSession()).rejects.toMatchObject({
      code: 'ROUND_DOCUMENT_MISSING',
      details: { role: 'architect', documentKind: 'design' }
    })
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

  it('starts no session for a previous round that it refuses', async () => {
    const { scriptedModel, readJournal, runLaterSession } = await prepareLaterSession({
      answers: [SAY_DONE],
      firstReviewerAnswers: [SAY_DONE]
    })

    await runLaterSession().catch(() => undefined)

    expect({
      architectCallCount: scriptedModel.prompts.length,
      journalRecordCount: (await readJournal()).length
    }).toEqual({ architectCallCount: 0, journalRecordCount: 4 })
  })
})

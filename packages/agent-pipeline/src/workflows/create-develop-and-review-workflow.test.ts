import { access, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import type { TRoundTask } from '@/rounds'
import { openTaskFolder, readTaskJournal } from '@/tasks'
import {
  createScriptedRoundAgent,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  SAY_DONE,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories
} from '@/test-fixtures'

import { createDevelopAndReviewWorkflow } from './create-develop-and-review-workflow.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}

const createTemporaryDirectory = useTemporaryDirectories()

type TWorkflowRunOptions = {
  readonly developerAnswers?: readonly TScriptedAnswer[]
  readonly reviewerAnswers?: readonly TScriptedAnswer[]
  readonly taskId?: string
  readonly hasWorkDirectory?: boolean
}

type TWorkflowRun = {
  readonly result: unknown
  readonly runId: string
  readonly tasksDirectory: string
  readonly developerModel: TScriptedModel
  readonly reviewerModel: TScriptedModel
}

async function runWorkflow({
  developerAnswers = DEVELOPER_ANSWERS_WITH_REPORT,
  reviewerAnswers = REVIEWER_ANSWERS_WITH_APPROVAL,
  taskId = TASK_ID,
  hasWorkDirectory = false
}: TWorkflowRunOptions = {}): Promise<TWorkflowRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const workDirectory = join(temporaryDirectory, 'work')
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const developer = createScriptedRoundAgent('developer', developerAnswers)
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const workflow = createDevelopAndReviewWorkflow({
    developer: developer.roundAgent,
    reviewer: reviewer.roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory
  })
  const run = await workflow.createRun()
  const result: unknown = await run.start({
    inputData: { taskId, task: TASK_TEXT, ...(hasWorkDirectory ? { workDirectory } : {}) }
  })
  return {
    result,
    runId: run.runId,
    tasksDirectory,
    developerModel: developer.scriptedModel,
    reviewerModel: reviewer.scriptedModel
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

const NOTHING_STARTED = { developerCallCount: 0, hasTasksDirectory: false }

async function startWithRefusedInput(inputData: TRoundTask): Promise<typeof NOTHING_STARTED> {
  const tasksDirectory = join(await createTemporaryDirectory(), 'tasks')
  const developer = createScriptedRoundAgent('developer', DEVELOPER_ANSWERS_WITH_REPORT)
  const workflow = createDevelopAndReviewWorkflow({
    developer: developer.roundAgent,
    reviewer: createScriptedRoundAgent('reviewer', REVIEWER_ANSWERS_WITH_APPROVAL).roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory
  })
  const run = await workflow.createRun()
  await run.start({ inputData }).catch(() => undefined)
  return {
    developerCallCount: developer.scriptedModel.prompts.length,
    hasTasksDirectory: await isThere(tasksDirectory)
  }
}

describe('createDevelopAndReviewWorkflow', () => {
  it('ends approved when the reviewer approves the work of the developer', async () => {
    const { result, tasksDirectory } = await runWorkflow()

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        taskDirectory: join(tasksDirectory, TASK_ID),
        sessions: [
          { role: 'developer', sessionPath: 'sessions/001-developer' },
          { role: 'reviewer', sessionPath: 'sessions/002-reviewer', verdict: 'approved' }
        ]
      }
    })
  })

  it('ends not finished with the session of the developer alone when it finished no report', async () => {
    const { result } = await runWorkflow({ developerAnswers: [SAY_DONE] })

    expect(result).toMatchObject({
      status: 'success',
      result: { outcome: 'not-finished', sessions: [{ role: 'developer' }] }
    })
  })

  it('does not start the reviewer when the developer finished no report', async () => {
    const { reviewerModel } = await runWorkflow({ developerAnswers: [SAY_DONE] })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('gives the work folder of its input to the developer', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [READ_NOTES, SAY_DONE],
      hasWorkDirectory: true
    })

    expect(JSON.stringify(developerModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('gives the work folder of its input to the reviewer', async () => {
    const { reviewerModel } = await runWorkflow({
      reviewerAnswers: [READ_NOTES, SAY_DONE],
      hasWorkDirectory: true
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('records its id and the id of its run in the journal of the task', async () => {
    const { runId, tasksDirectory } = await runWorkflow()

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    expect(journal.filter((record) => record.type === 'session-started')).toMatchObject([
      { runId, workflowId: 'develop-and-review', role: 'developer' },
      { runId, workflowId: 'develop-and-review', role: 'reviewer' }
    ])
  })

  it('fails for a task id that is not a slug', async () => {
    const { result } = await runWorkflow({ taskId: 'Not a slug' })

    expect(result).toMatchObject({ status: 'failed', error: { code: 'INVALID_TASK_ID' } })
  })

  it('starts nothing for a task without a text', async () => {
    expect(await startWithRefusedInput({ taskId: TASK_ID, task: '' })).toEqual(NOTHING_STARTED)
  })

  it('starts nothing for a work folder that is not an absolute path', async () => {
    expect(
      await startWithRefusedInput({ taskId: TASK_ID, task: TASK_TEXT, workDirectory: 'work' })
    ).toEqual(NOTHING_STARTED)
  })

  it('starts nothing for a work folder without a path', async () => {
    expect(
      await startWithRefusedInput({ taskId: TASK_ID, task: TASK_TEXT, workDirectory: '' })
    ).toEqual(NOTHING_STARTED)
  })
})

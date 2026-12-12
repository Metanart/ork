import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { openTaskFolder } from './task-folder.js'
import { readTaskJournal } from './task-journal.js'
import { startTaskSession } from './task-session.js'

const TASK_ID = 'add-sum-function'
const TASK_TEXT = 'Write a sum function.'
const EDITED_TASK_TEXT = 'Write a sum function that also adds arrays.'

let tasksDirectory = ''

beforeEach(async () => {
  tasksDirectory = await mkdtemp(join(tmpdir(), 'ork-tasks-'))
})

afterEach(async () => {
  await rm(tasksDirectory, { recursive: true, force: true })
})

describe('openTaskFolder', () => {
  it('returns the paths of the task folder named by the task id', async () => {
    const taskFolder = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    const taskDirectory = join(tasksDirectory, TASK_ID)
    expect(taskFolder).toEqual({
      taskId: TASK_ID,
      taskDirectory,
      taskFileDirectory: join(taskDirectory, 'task'),
      taskFile: join(taskDirectory, 'task', 'task.md'),
      journalFile: join(taskDirectory, 'journal.jsonl'),
      sessionsDirectory: join(taskDirectory, 'sessions'),
      workDirectory: join(taskDirectory, 'work')
    })
  })

  it('writes the task text into task.md', async () => {
    const { taskFile } = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    await expect(readFile(taskFile, 'utf8')).resolves.toBe(TASK_TEXT)
  })

  it('creates an empty journal and the folders for sessions and work', async () => {
    const { journalFile, sessionsDirectory, workDirectory } = await openTaskFolder({
      tasksDirectory,
      taskId: TASK_ID,
      task: TASK_TEXT
    })

    await expect(readFile(journalFile, 'utf8')).resolves.toBe('')
    await expect(readdir(sessionsDirectory)).resolves.toEqual([])
    expect((await stat(workDirectory)).isDirectory()).toBe(true)
  })

  it('keeps the journal and the task text when the task folder is opened again with the same task', async () => {
    const firstOpening = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    await startTaskSession(firstOpening, {
      runId: 'run-1',
      workflowId: 'develop-and-review',
      agentId: 'logic-developer-agent',
      role: 'developer'
    })

    const secondOpening = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    await expect(readFile(secondOpening.taskFile, 'utf8')).resolves.toBe(TASK_TEXT)
    await expect(readTaskJournal(secondOpening)).resolves.toHaveLength(1)
  })

  it('writes another task text over task.md when the task folder is opened again with it', async () => {
    await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    const { taskFile } = await openTaskFolder({
      tasksDirectory,
      taskId: TASK_ID,
      task: EDITED_TASK_TEXT
    })

    await expect(readFile(taskFile, 'utf8')).resolves.toBe(EDITED_TASK_TEXT)
  })

  it('keeps the journal when the task folder is opened again with another task text', async () => {
    const firstOpening = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    await startTaskSession(firstOpening, {
      runId: 'run-1',
      workflowId: 'develop-and-review',
      agentId: 'logic-developer-agent',
      role: 'developer'
    })

    const secondOpening = await openTaskFolder({
      tasksDirectory,
      taskId: TASK_ID,
      task: EDITED_TASK_TEXT
    })

    await expect(readTaskJournal(secondOpening)).resolves.toHaveLength(1)
  })

  it.each(['Add-Sum', 'add_sum', 'add sum', 'add/sum', '../add-sum', '-add-sum', 'add--sum', ''])(
    'fails with INVALID_TASK_ID and creates nothing when the task id is "%s"',
    async (taskId) => {
      await expect(
        openTaskFolder({ tasksDirectory, taskId, task: TASK_TEXT })
      ).rejects.toMatchObject({ code: 'INVALID_TASK_ID', details: { taskId } })
      await expect(readdir(tasksDirectory)).resolves.toEqual([])
    }
  )
})

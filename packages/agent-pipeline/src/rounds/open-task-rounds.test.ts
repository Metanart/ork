import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { useTemporaryDirectories } from '@/test-fixtures'

import { openTaskRounds } from './open-task-rounds.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'

const createTemporaryDirectory = useTemporaryDirectories()

async function createTasksDirectory(): Promise<string> {
  return join(await createTemporaryDirectory(), 'tasks')
}

describe('openTaskRounds', () => {
  it('names the folder of the task', async () => {
    const tasksDirectory = await createTasksDirectory()

    const taskRounds = await openTaskRounds({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(taskRounds.taskDirectory).toBe(join(tasksDirectory, TASK_ID))
  })

  it('writes the task into the folder of the task', async () => {
    const tasksDirectory = await createTasksDirectory()

    await openTaskRounds({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(await readFile(join(tasksDirectory, TASK_ID, 'task', 'task.md'), 'utf8')).toBe(TASK_TEXT)
  })

  it('starts with no rounds', async () => {
    const tasksDirectory = await createTasksDirectory()

    const taskRounds = await openTaskRounds({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(taskRounds.rounds).toEqual([])
  })

  it('keeps the task and its work folder', async () => {
    const tasksDirectory = await createTasksDirectory()
    const workDirectory = join(tasksDirectory, '..', 'work')

    const taskRounds = await openTaskRounds({
      tasksDirectory,
      taskId: TASK_ID,
      task: TASK_TEXT,
      workDirectory
    })

    expect(taskRounds).toMatchObject({ taskId: TASK_ID, task: TASK_TEXT, workDirectory })
  })

  it('names no work folder when none was given', async () => {
    const tasksDirectory = await createTasksDirectory()

    const taskRounds = await openTaskRounds({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(taskRounds).not.toHaveProperty('workDirectory')
  })

  it('refuses a task id that is not a slug', async () => {
    const tasksDirectory = await createTasksDirectory()

    await expect(
      openTaskRounds({ tasksDirectory, taskId: 'Not a slug', task: TASK_TEXT })
    ).rejects.toMatchObject({ code: 'INVALID_TASK_ID' })
  })
})

import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { taskIdSchema } from './task-folder.schemas.js'
import type {
  TDescribeTaskFolderOptions,
  TOpenTaskFolderOptions,
  TTaskFolder
} from './task-folder.types.js'
import { TaskFolderError } from './task-folder-error.js'

export const SESSIONS_FOLDER_NAME = 'sessions'

export function describeTaskFolder({
  tasksDirectory,
  taskId
}: TDescribeTaskFolderOptions): TTaskFolder {
  const taskDirectory = join(tasksDirectory, taskId)
  const taskFileDirectory = join(taskDirectory, 'task')
  return {
    taskId,
    taskDirectory,
    taskFileDirectory,
    taskFile: join(taskFileDirectory, 'task.md'),
    journalFile: join(taskDirectory, 'journal.jsonl'),
    sessionsDirectory: join(taskDirectory, SESSIONS_FOLDER_NAME),
    workDirectory: join(taskDirectory, 'work')
  }
}

export async function openTaskFolder({
  tasksDirectory,
  taskId,
  task
}: TOpenTaskFolderOptions): Promise<TTaskFolder> {
  if (!taskIdSchema.safeParse(taskId).success) {
    throw new TaskFolderError(
      'INVALID_TASK_ID',
      `The task id "${taskId}" is not a kebab-case slug`,
      { taskId }
    )
  }
  const taskFolder = describeTaskFolder({ tasksDirectory, taskId })
  await mkdir(taskFolder.taskFileDirectory, { recursive: true })
  await mkdir(taskFolder.sessionsDirectory, { recursive: true })
  await mkdir(taskFolder.workDirectory, { recursive: true })
  await writeFile(taskFolder.taskFile, task)
  await writeFile(taskFolder.journalFile, '', { flag: 'a' })
  return taskFolder
}

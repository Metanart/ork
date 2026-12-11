import { join } from 'node:path'

import { openTaskFolder, recordTaskWorktree } from '@/tasks'
import { openWorktree } from '@/worktrees'

import type { TOpenTaskRoundsOptions, TTaskRounds } from './round.types.js'
import { RoundError } from './round-error.js'

const TASK_BRANCH_PREFIX = 'pipeline/'

export async function openTaskRounds({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  baseRef,
  worktreeSettings
}: TOpenTaskRoundsOptions): Promise<TTaskRounds> {
  if (baseRef !== undefined && workDirectory !== undefined) {
    throw new RoundError(
      'ROUND_WORK_FOLDER_CONFLICT',
      `The task ${taskId} names a base ref and a work folder: a base ref gives the task a worktree as its work folder`,
      { taskId }
    )
  }
  if (baseRef !== undefined && worktreeSettings === undefined) {
    throw new RoundError(
      'ROUND_REPOSITORY_MISSING',
      `The task ${taskId} names a base ref, but there is no repository to make its worktree from`,
      { taskId }
    )
  }
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const taskRounds = { taskId, task, taskDirectory: taskFolder.taskDirectory, rounds: [] }
  if (baseRef === undefined || worktreeSettings === undefined) {
    return { ...taskRounds, workDirectory: workDirectory ?? taskFolder.workDirectory }
  }
  const worktree = await openWorktree({
    repositoryDirectory: worktreeSettings.repositoryDirectory,
    worktreeDirectory: join(worktreeSettings.worktreesDirectory, taskId),
    branch: TASK_BRANCH_PREFIX + taskId,
    baseRef
  })
  await recordTaskWorktree(taskFolder, worktree.isCreated ? { ...worktree, baseRef } : worktree)
  return { ...taskRounds, workDirectory: worktree.worktreeDirectory, branch: worktree.branch }
}

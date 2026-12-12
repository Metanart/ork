import { join } from 'node:path'

import { openTaskFolder, recordTaskWorktree } from '@/tasks'
import { openWorktree } from '@/worktrees'

import { PipelineError } from './pipeline-error.js'
import type { TOpenPipelineRunOptions, TPipelineRun } from './pipeline-run.types.js'

const TASK_BRANCH_PREFIX = 'pipeline/'

export async function openPipelineRun({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  baseRef,
  worktreeSettings
}: TOpenPipelineRunOptions): Promise<TPipelineRun> {
  if (baseRef !== undefined && workDirectory !== undefined) {
    throw new PipelineError(
      'PIPELINE_WORK_FOLDER_CONFLICT',
      `The task ${taskId} names a base ref and a work folder: a base ref gives the task a worktree as its work folder`,
      { taskId }
    )
  }
  if (baseRef !== undefined && worktreeSettings === undefined) {
    throw new PipelineError(
      'PIPELINE_REPOSITORY_MISSING',
      `The task ${taskId} names a base ref, but there is no repository to make its worktree from`,
      { taskId }
    )
  }
  const startedAt = new Date().toISOString()
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const pipelineRun = {
    taskId,
    task,
    taskDirectory: taskFolder.taskDirectory,
    startedAt,
    cycles: []
  }
  if (baseRef === undefined || worktreeSettings === undefined) {
    return { ...pipelineRun, workDirectory: workDirectory ?? taskFolder.workDirectory }
  }
  const worktree = await openWorktree({
    repositoryDirectory: worktreeSettings.repositoryDirectory,
    worktreeDirectory: join(worktreeSettings.worktreesDirectory, taskId),
    branch: TASK_BRANCH_PREFIX + taskId,
    baseRef
  })
  await recordTaskWorktree(taskFolder, worktree.isCreated ? { ...worktree, baseRef } : worktree)
  return { ...pipelineRun, workDirectory: worktree.worktreeDirectory, branch: worktree.branch }
}

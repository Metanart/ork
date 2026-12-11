import { basename } from 'node:path'

import { openTaskFolder } from '@/tasks'

import type { TRoundSession, TRunDeveloperSessionOptions } from './round.types.js'
import { formatDeveloperSessionTask } from './round-session-tasks.js'
import { runRoundSession } from './run-round-session.js'

export async function runDeveloperSession({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  runId,
  workflowId,
  developer,
  documentKindPresetByKind
}: TRunDeveloperSessionOptions): Promise<TRoundSession> {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  return runRoundSession({
    taskFolder,
    workDirectory,
    runId,
    workflowId,
    role: 'developer',
    roundAgent: developer,
    documentKindPresetByKind,
    sessionTask: formatDeveloperSessionTask(basename(taskFolder.taskFile)),
    givenDocumentPaths: [taskFolder.taskFile]
  })
}

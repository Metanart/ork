import { basename } from 'node:path'

import { openTaskFolder } from '@/tasks'

import {
  formatArchitectSessionTask,
  formatRepeatedArchitectSessionTask
} from './design-round-session-tasks.js'
import { resolveRoundDocumentPath } from './resolve-round-document-path.js'
import type {
  TRoundSession,
  TRunArchitectSessionOptions,
  TRunRoundSessionOptions
} from './round.types.js'
import { DESIGN_DOCUMENT_KIND, FINDINGS_DOCUMENT_KIND } from './round-document-kinds.js'
import { runRoundSession } from './run-round-session.js'

export async function runArchitectSession({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  runId,
  workflowId,
  architect,
  documentKindPresetByKind,
  previousRound
}: TRunArchitectSessionOptions): Promise<TRoundSession> {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const { taskDirectory, taskFile } = taskFolder
  const taskFileName = basename(taskFile)
  const architectSession: Omit<TRunRoundSessionOptions, 'sessionTask' | 'givenDocumentPaths'> = {
    taskFolder,
    workDirectory,
    runId,
    workflowId,
    role: 'architect',
    roundAgent: architect,
    documentKindPresetByKind
  }
  if (previousRound === undefined) {
    return runRoundSession({
      ...architectSession,
      sessionTask: formatArchitectSessionTask(taskFileName),
      givenDocumentPaths: [taskFile]
    })
  }
  const designPath = resolveRoundDocumentPath({
    taskDirectory,
    round: previousRound,
    role: 'architect',
    documentKind: DESIGN_DOCUMENT_KIND
  })
  const findingsPath = resolveRoundDocumentPath({
    taskDirectory,
    round: previousRound,
    role: 'reviewer',
    documentKind: FINDINGS_DOCUMENT_KIND
  })
  return runRoundSession({
    ...architectSession,
    sessionTask: formatRepeatedArchitectSessionTask({
      taskFileName,
      designFileName: basename(designPath),
      findingsFileName: basename(findingsPath)
    }),
    givenDocumentPaths: [taskFile, designPath, findingsPath]
  })
}

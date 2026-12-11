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
import {
  PREVIOUS_DESIGN_DOCUMENT_DESCRIPTION,
  PREVIOUS_FINDINGS_DOCUMENT_DESCRIPTION,
  TASK_DOCUMENT_DESCRIPTION
} from './round-given-document-descriptions.js'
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
  const taskDocument = { path: taskFile, description: TASK_DOCUMENT_DESCRIPTION }
  const architectSession: Omit<TRunRoundSessionOptions, 'sessionTask' | 'givenDocuments'> = {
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
      givenDocuments: [taskDocument]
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
    givenDocuments: [
      taskDocument,
      { path: designPath, description: PREVIOUS_DESIGN_DOCUMENT_DESCRIPTION },
      { path: findingsPath, description: PREVIOUS_FINDINGS_DOCUMENT_DESCRIPTION }
    ]
  })
}

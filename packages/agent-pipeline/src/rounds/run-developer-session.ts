import { basename } from 'node:path'

import { openTaskFolder } from '@/tasks'

import { resolveRoundDocumentPath } from './resolve-round-document-path.js'
import type {
  TRoundSession,
  TRunDeveloperSessionOptions,
  TRunRoundSessionOptions
} from './round.types.js'
import { FINDINGS_DOCUMENT_KIND, REPORT_DOCUMENT_KIND } from './round-document-kinds.js'
import {
  APPROVED_DESIGN_DOCUMENT_DESCRIPTION,
  PREVIOUS_FINDINGS_DOCUMENT_DESCRIPTION,
  PREVIOUS_REPORT_DOCUMENT_DESCRIPTION,
  TASK_DOCUMENT_DESCRIPTION
} from './round-given-document-descriptions.js'
import {
  formatDeveloperSessionTask,
  formatRepeatedDeveloperSessionTask
} from './round-session-tasks.js'
import { runRoundSession } from './run-round-session.js'

export async function runDeveloperSession({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  runId,
  workflowId,
  developer,
  documentKindPresetByKind,
  designPath,
  previousRound
}: TRunDeveloperSessionOptions): Promise<TRoundSession> {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const { taskDirectory, taskFile } = taskFolder
  const taskFileName = basename(taskFile)
  const designFileName = designPath === undefined ? undefined : basename(designPath)
  const taskDocument = { path: taskFile, description: TASK_DOCUMENT_DESCRIPTION }
  const designDocuments =
    designPath === undefined
      ? []
      : [{ path: designPath, description: APPROVED_DESIGN_DOCUMENT_DESCRIPTION }]
  const developerSession: Omit<TRunRoundSessionOptions, 'sessionTask' | 'givenDocuments'> = {
    taskFolder,
    workDirectory,
    runId,
    workflowId,
    role: 'developer',
    roundAgent: developer,
    documentKindPresetByKind
  }
  if (previousRound === undefined) {
    return runRoundSession({
      ...developerSession,
      sessionTask: formatDeveloperSessionTask({ taskFileName, designFileName }),
      givenDocuments: [taskDocument, ...designDocuments]
    })
  }
  const reportPath = resolveRoundDocumentPath({
    taskDirectory,
    round: previousRound,
    role: 'developer',
    documentKind: REPORT_DOCUMENT_KIND
  })
  const findingsPath = resolveRoundDocumentPath({
    taskDirectory,
    round: previousRound,
    role: 'reviewer',
    documentKind: FINDINGS_DOCUMENT_KIND
  })
  return runRoundSession({
    ...developerSession,
    sessionTask: formatRepeatedDeveloperSessionTask({
      taskFileName,
      reportFileName: basename(reportPath),
      findingsFileName: basename(findingsPath),
      designFileName
    }),
    givenDocuments: [
      taskDocument,
      ...designDocuments,
      { path: reportPath, description: PREVIOUS_REPORT_DOCUMENT_DESCRIPTION },
      { path: findingsPath, description: PREVIOUS_FINDINGS_DOCUMENT_DESCRIPTION }
    ]
  })
}

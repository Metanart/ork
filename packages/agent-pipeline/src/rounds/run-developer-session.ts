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
  const designPaths = designPath === undefined ? [] : [designPath]
  const developerSession: Omit<TRunRoundSessionOptions, 'sessionTask' | 'givenDocumentPaths'> = {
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
      givenDocumentPaths: [taskFile, ...designPaths]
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
    givenDocumentPaths: [taskFile, ...designPaths, reportPath, findingsPath]
  })
}

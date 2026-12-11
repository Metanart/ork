import { basename, join } from 'node:path'

import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { openTaskFolder } from '@/tasks'

import type { TReviewDeveloperSessionOptions, TRound } from './round.types.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './round-outcomes.js'
import { formatReviewerSessionTask } from './round-session-tasks.js'
import { runRoundSession } from './run-round-session.js'

const REVIEWED_DOCUMENT_KIND: TWrittenDocumentKind = 'report'

export async function reviewDeveloperSession({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  runId,
  workflowId,
  reviewer,
  documentKindPresetByKind,
  developerSession
}: TReviewDeveloperSessionOptions): Promise<TRound> {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const { taskDirectory, taskFile } = taskFolder
  const report = developerSession.finishedDocuments.find(
    (finishedDocument) => finishedDocument.kind === REVIEWED_DOCUMENT_KIND
  )
  if (report === undefined) {
    return { outcome: NOT_FINISHED_ROUND_OUTCOME, taskDirectory, sessions: [developerSession] }
  }
  const reportPath = join(taskDirectory, report.path)
  const reviewerSession = await runRoundSession({
    taskFolder,
    workDirectory,
    runId,
    workflowId,
    role: 'reviewer',
    roundAgent: reviewer,
    documentKindPresetByKind,
    sessionTask: formatReviewerSessionTask({
      taskFileName: basename(taskFile),
      reportFileName: basename(reportPath)
    }),
    givenDocumentPaths: [taskFile, reportPath]
  })
  return {
    outcome: reviewerSession.verdict ?? NOT_FINISHED_ROUND_OUTCOME,
    taskDirectory,
    sessions: [developerSession, reviewerSession]
  }
}

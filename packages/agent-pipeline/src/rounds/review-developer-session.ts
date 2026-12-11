import { basename, join } from 'node:path'

import type { TAgentSessionEndReason } from '@/agents'
import { openTaskFolder } from '@/tasks'

import { resolveRoundDocumentPath } from './resolve-round-document-path.js'
import type { TReviewDeveloperSessionOptions, TRound } from './round.types.js'
import { FINDINGS_DOCUMENT_KIND, REPORT_DOCUMENT_KIND } from './round-document-kinds.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './round-outcomes.js'
import {
  formatRepeatedReviewerSessionTask,
  formatReviewerSessionTask
} from './round-session-tasks.js'
import { runRoundSession } from './run-round-session.js'

const AGENT_ENDED_SESSION_END_REASON: TAgentSessionEndReason = 'agent-ended'

export async function reviewDeveloperSession({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  runId,
  workflowId,
  reviewer,
  documentKindPresetByKind,
  developerSession,
  designPath,
  previousRound
}: TReviewDeveloperSessionOptions): Promise<TRound> {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const { taskDirectory, taskFile } = taskFolder
  const report = developerSession.finishedDocuments.find(
    (finishedDocument) => finishedDocument.kind === REPORT_DOCUMENT_KIND
  )
  if (report === undefined || developerSession.endReason !== AGENT_ENDED_SESSION_END_REASON) {
    return { outcome: NOT_FINISHED_ROUND_OUTCOME, sessions: [developerSession] }
  }
  const reportPath = join(taskDirectory, report.path)
  const fileNames = {
    taskFileName: basename(taskFile),
    reportFileName: basename(reportPath),
    designFileName: designPath === undefined ? undefined : basename(designPath)
  }
  const designPaths = designPath === undefined ? [] : [designPath]
  const previousFindingsPath =
    previousRound === undefined
      ? undefined
      : resolveRoundDocumentPath({
          taskDirectory,
          round: previousRound,
          role: 'reviewer',
          documentKind: FINDINGS_DOCUMENT_KIND
        })
  const reviewerSession = await runRoundSession({
    taskFolder,
    workDirectory,
    runId,
    workflowId,
    role: 'reviewer',
    roundAgent: reviewer,
    documentKindPresetByKind,
    sessionTask:
      previousFindingsPath === undefined
        ? formatReviewerSessionTask(fileNames)
        : formatRepeatedReviewerSessionTask({
            ...fileNames,
            findingsFileName: basename(previousFindingsPath)
          }),
    givenDocumentPaths:
      previousFindingsPath === undefined
        ? [taskFile, ...designPaths, reportPath]
        : [taskFile, ...designPaths, reportPath, previousFindingsPath]
  })
  return {
    outcome: reviewerSession.verdict ?? NOT_FINISHED_ROUND_OUTCOME,
    sessions: [developerSession, reviewerSession]
  }
}

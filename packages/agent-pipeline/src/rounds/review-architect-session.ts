import { basename, join } from 'node:path'

import type { TAgentSessionEndReason } from '@/agents'
import { openTaskFolder } from '@/tasks'

import {
  formatDesignReviewerSessionTask,
  formatRepeatedDesignReviewerSessionTask
} from './design-round-session-tasks.js'
import { resolveRoundDocumentPath } from './resolve-round-document-path.js'
import type { TReviewArchitectSessionOptions, TRound } from './round.types.js'
import { DESIGN_DOCUMENT_KIND, FINDINGS_DOCUMENT_KIND } from './round-document-kinds.js'
import {
  CURRENT_DESIGN_DOCUMENT_DESCRIPTION,
  PREVIOUS_FINDINGS_DOCUMENT_DESCRIPTION,
  TASK_DOCUMENT_DESCRIPTION
} from './round-given-document-descriptions.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './round-outcomes.js'
import { runRoundSession } from './run-round-session.js'

const AGENT_ENDED_SESSION_END_REASON: TAgentSessionEndReason = 'agent-ended'

export async function reviewArchitectSession({
  tasksDirectory,
  taskId,
  task,
  workDirectory,
  runId,
  workflowId,
  reviewer,
  documentKindPresetByKind,
  architectSession,
  previousRound
}: TReviewArchitectSessionOptions): Promise<TRound> {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const { taskDirectory, taskFile } = taskFolder
  const design = architectSession.finishedDocuments.find(
    (finishedDocument) => finishedDocument.kind === DESIGN_DOCUMENT_KIND
  )
  if (design === undefined || architectSession.endReason !== AGENT_ENDED_SESSION_END_REASON) {
    return { outcome: NOT_FINISHED_ROUND_OUTCOME, sessions: [architectSession] }
  }
  const designPath = join(taskDirectory, design.path)
  const fileNames = { taskFileName: basename(taskFile), designFileName: basename(designPath) }
  const givenDocuments = [
    { path: taskFile, description: TASK_DOCUMENT_DESCRIPTION },
    { path: designPath, description: CURRENT_DESIGN_DOCUMENT_DESCRIPTION }
  ]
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
        ? formatDesignReviewerSessionTask(fileNames)
        : formatRepeatedDesignReviewerSessionTask({
            ...fileNames,
            findingsFileName: basename(previousFindingsPath)
          }),
    givenDocuments:
      previousFindingsPath === undefined
        ? givenDocuments
        : [
            ...givenDocuments,
            { path: previousFindingsPath, description: PREVIOUS_FINDINGS_DOCUMENT_DESCRIPTION }
          ]
  })
  return {
    outcome: reviewerSession.verdict ?? NOT_FINISHED_ROUND_OUTCOME,
    sessions: [architectSession, reviewerSession]
  }
}

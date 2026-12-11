import { relative, sep } from 'node:path'

import { resolveDocumentFilePath, runAgentSession } from '@/agents'
import { finishTaskSession, startTaskSession } from '@/tasks'

import type { TRoundSession, TRunRoundSessionOptions } from './round.types.js'

const SESSION_PATH_SEPARATOR = '/'

function formatSessionFileName(sessionDirectory: string, filePath: string): string {
  return relative(sessionDirectory, filePath).split(sep).join(SESSION_PATH_SEPARATOR)
}

export async function runRoundSession({
  taskFolder,
  workDirectory,
  runId,
  workflowId,
  role,
  roundAgent,
  documentKindPresetByKind,
  sessionTask,
  givenDocumentPaths
}: TRunRoundSessionOptions): Promise<TRoundSession> {
  const { number, sessionDirectory, sessionPath } = await startTaskSession(taskFolder, {
    runId,
    workflowId,
    agentId: role,
    role
  })
  const sessionOutcome = await runAgentSession({
    ...roundAgent,
    documentKindPresetByKind,
    task: sessionTask,
    sessionDirectory,
    workDirectory: workDirectory ?? taskFolder.workDirectory,
    givenDocumentPaths
  })
  const contractFiles = sessionOutcome.finishedDocumentKinds.map((documentKind) => ({
    kind: documentKind,
    fileName: formatSessionFileName(
      sessionDirectory,
      resolveDocumentFilePath(sessionDirectory, documentKind)
    )
  }))
  await finishTaskSession(taskFolder, {
    number,
    status: sessionOutcome.endReason,
    contractFiles,
    usage: {
      inputTokens: sessionOutcome.inputTokenCount,
      outputTokens: sessionOutcome.outputTokenCount,
      cachedInputTokens: sessionOutcome.cachedInputTokenCount,
      totalTokens: sessionOutcome.totalTokenCount
    }
  })
  return {
    role,
    sessionPath,
    endReason: sessionOutcome.endReason,
    finishedDocuments: contractFiles.map(({ kind, fileName }) => ({
      kind,
      path: sessionPath + SESSION_PATH_SEPARATOR + fileName
    })),
    verdict: sessionOutcome.verdict,
    agentStepCount: sessionOutcome.agentStepCount,
    inputTokenCount: sessionOutcome.inputTokenCount,
    outputTokenCount: sessionOutcome.outputTokenCount,
    cachedInputTokenCount: sessionOutcome.cachedInputTokenCount,
    totalTokenCount: sessionOutcome.totalTokenCount
  }
}

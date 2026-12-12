import { relative, sep } from 'node:path'

import { resolveDocumentFilePath, runAgentSession } from '@/agents'
import { finishTaskSession, startTaskSession } from '@/tasks'

import type { TPipelineSession, TRunPipelineSessionOptions } from './pipeline-run.types.js'

const SESSION_PATH_SEPARATOR = '/'

function formatSessionFileName(sessionDirectory: string, filePath: string): string {
  return relative(sessionDirectory, filePath).split(sep).join(SESSION_PATH_SEPARATOR)
}

export async function runPipelineSession({
  taskFolder,
  workDirectory,
  runId,
  workflowId,
  stepKind,
  agentPresetName,
  pipelineAgent,
  documentKindPresetByKind,
  sessionTask,
  givenDocuments,
  givenDocumentInstructions,
  limitInstructions,
  tokenAllowance,
  deadline
}: TRunPipelineSessionOptions): Promise<TPipelineSession> {
  const { number, sessionDirectory, sessionPath } = await startTaskSession(taskFolder, {
    runId,
    workflowId,
    agentId: agentPresetName,
    role: pipelineAgent.agentPreset.role
  })
  const sessionOutcome = await runAgentSession({
    ...pipelineAgent,
    documentKindPresetByKind,
    task: sessionTask,
    sessionDirectory,
    workDirectory,
    givenDocuments,
    givenDocumentInstructions,
    limitInstructions,
    ...(tokenAllowance === undefined ? {} : { tokenAllowance }),
    ...(deadline === undefined ? {} : { deadline })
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
    stepKind,
    agentPresetName,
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

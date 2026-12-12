import { openTaskFolder } from '@/tasks'

import { findPipelineCycleRun } from './find-pipeline-cycle-run.js'
import type { TPipelineSession, TRunPipelineStepSessionOptions } from './pipeline-run.types.js'
import { resolvePipelineDeadline } from './resolve-pipeline-deadline.js'
import { resolvePipelineGivenDocuments } from './resolve-pipeline-given-documents.js'
import { resolvePipelineTokenAllowance } from './resolve-pipeline-token-allowance.js'
import { runPipelineSession } from './run-pipeline-session.js'
import { selectPipelineAgent } from './select-pipeline-agent.js'

export async function runPipelineStepSession({
  pipelineRun,
  cyclePreset,
  stepKind,
  currentRoundSessions,
  handoverSession,
  runId,
  workflowId,
  tasksDirectory,
  documentKindPresetByKind,
  agentByName,
  agentPresetByName,
  pipelineLimits
}: TRunPipelineStepSessionOptions): Promise<TPipelineSession> {
  const stepPreset = cyclePreset.round.steps[stepKind]
  const { agentPresetName, sessionTask, givenDocumentInstructions, limitInstructions } = stepPreset
  const cycleRun = findPipelineCycleRun(pipelineRun, cyclePreset.name)
  const pipelineAgent = selectPipelineAgent({ agentPresetName, agentByName, agentPresetByName })
  const { taskId, task, workDirectory } = pipelineRun
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
  const givenDocuments = resolvePipelineGivenDocuments({
    pipelineRun,
    cycleRun,
    stepPreset,
    taskFile: taskFolder.taskFile,
    currentRoundSessions,
    handoverSession
  })
  const tokenAllowance = resolvePipelineTokenAllowance({
    pipelineRun,
    currentRoundSessions,
    pipelineLimits
  })
  const deadline = resolvePipelineDeadline({ pipelineRun, pipelineLimits })
  return runPipelineSession({
    taskFolder,
    workDirectory,
    runId,
    workflowId,
    stepKind,
    agentPresetName,
    pipelineAgent,
    documentKindPresetByKind,
    sessionTask: cycleRun.rounds.length === 0 ? sessionTask.firstRound : sessionTask.laterRound,
    givenDocuments,
    givenDocumentInstructions,
    limitInstructions,
    ...(tokenAllowance === undefined ? {} : { tokenAllowance }),
    ...(deadline === undefined ? {} : { deadline })
  })
}

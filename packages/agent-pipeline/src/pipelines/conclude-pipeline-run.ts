import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import type {
  TPipelineCycleRun,
  TPipelineRun,
  TPipelineRunEnd,
  TPipelineRunResult,
  TPipelineSession
} from './pipeline-run.types.js'
import {
  AGENT_ENDED_SESSION_END_REASON,
  AGENT_SESSION_LIMIT_BY_END_REASON,
  DEADLINE_SESSION_END_REASON,
  TOKEN_ALLOWANCE_SESSION_END_REASON
} from './pipeline-run-ends.js'

function resolveSessionEnd(
  cycleName: string,
  { stepKind, endReason }: TPipelineSession
): TPipelineRunEnd {
  if (endReason === AGENT_ENDED_SESSION_END_REASON) {
    return { type: 'incomplete-end', scope: 'agent-session', cycleName, stepKind }
  }
  if (endReason === TOKEN_ALLOWANCE_SESSION_END_REASON) {
    return { type: 'stop', scope: 'pipeline', limit: 'token-count' }
  }
  if (endReason === DEADLINE_SESSION_END_REASON) {
    return { type: 'stop', scope: 'pipeline', limit: 'duration' }
  }
  return {
    type: 'stop',
    scope: 'agent-session',
    cycleName,
    stepKind,
    limit: AGENT_SESSION_LIMIT_BY_END_REASON[endReason]
  }
}

function resolvePipelineRunEnd(lastCycleRun: TPipelineCycleRun | undefined): TPipelineRunEnd {
  const lastRound = lastCycleRun?.rounds.at(-1)
  const lastSession = lastRound?.sessions.at(-1)
  if (lastCycleRun === undefined || lastRound === undefined || lastSession === undefined) {
    return { type: 'incomplete-end', scope: 'pipeline' }
  }
  switch (lastRound.outcome) {
    case 'approved':
      return { type: 'finish' }
    case 'changes-required':
      return { type: 'stop', scope: 'cycle', cycleName: lastCycleRun.name, limit: 'round-count' }
    case NOT_FINISHED_ROUND_OUTCOME:
      return resolveSessionEnd(lastCycleRun.name, lastSession)
  }
}

export function concludePipelineRun({
  workDirectory,
  branch,
  taskDirectory,
  cycles,
  stop
}: TPipelineRun): TPipelineRunResult {
  return {
    outcome: cycles.at(-1)?.rounds.at(-1)?.outcome ?? NOT_FINISHED_ROUND_OUTCOME,
    end: stop === undefined ? resolvePipelineRunEnd(cycles.at(-1)) : { type: 'stop', ...stop },
    workDirectory,
    ...(branch === undefined ? {} : { branch }),
    taskDirectory,
    cycles
  }
}

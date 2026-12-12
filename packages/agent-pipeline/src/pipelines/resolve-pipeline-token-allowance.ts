import type {
  TPipelineStopEffect,
  TResolvePipelineTokenAllowanceOptions
} from './pipeline-run.types.js'
import { countPipelineSessionTokens, listPipelineSessions } from './pipeline-run-usage.js'

const SESSION_ENDING_STOP_EFFECT = 'end-after-agent-step' satisfies TPipelineStopEffect

export function resolvePipelineTokenAllowance({
  pipelineRun,
  currentRoundSessions,
  pipelineLimits
}: TResolvePipelineTokenAllowanceOptions): number | undefined {
  const tokenCountLimit = pipelineLimits['token-count']
  if (tokenCountLimit === null || tokenCountLimit.stopEffect !== SESSION_ENDING_STOP_EFFECT) {
    return undefined
  }
  return (
    tokenCountLimit.maximum -
    countPipelineSessionTokens([...listPipelineSessions(pipelineRun), ...currentRoundSessions])
  )
}

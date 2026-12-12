import type { TResolvePipelineDeadlineOptions } from './pipeline-run.types.js'
import { SESSION_ENDING_STOP_EFFECT } from './pipeline-run-ends.js'

export function resolvePipelineDeadline({
  pipelineRun,
  pipelineLimits
}: TResolvePipelineDeadlineOptions): number | undefined {
  const durationLimit = pipelineLimits.duration
  if (durationLimit === null || durationLimit.stopEffect !== SESSION_ENDING_STOP_EFFECT) {
    return undefined
  }
  return Date.parse(pipelineRun.startedAt) + durationLimit.maximum
}

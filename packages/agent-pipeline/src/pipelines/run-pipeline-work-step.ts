import type { TPipelineSession, TRunPipelineWorkStepOptions } from './pipeline-run.types.js'
import { runPipelineStepSession } from './run-pipeline-step-session.js'

export function runPipelineWorkStep(
  options: TRunPipelineWorkStepOptions
): Promise<TPipelineSession> {
  return runPipelineStepSession({ ...options, stepKind: 'work', currentRoundSessions: [] })
}

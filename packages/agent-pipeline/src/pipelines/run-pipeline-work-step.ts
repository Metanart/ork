import type { TPipelineStepRun, TRunPipelineWorkStepOptions } from './pipeline-run.types.js'
import { runPipelineStep } from './run-pipeline-step.js'

export function runPipelineWorkStep(
  options: TRunPipelineWorkStepOptions
): Promise<TPipelineStepRun> {
  return runPipelineStep({ ...options, stepKind: 'work', currentRoundSessions: [] })
}

import { PipelineError } from './pipeline-error.js'
import type { TPipelineCycleRun, TPipelineRun } from './pipeline-run.types.js'

export function findPipelineCycleRun(
  pipelineRun: TPipelineRun,
  cycleName: string
): TPipelineCycleRun {
  const cycleRun = pipelineRun.cycles.find((startedCycleRun) => startedCycleRun.name === cycleName)
  if (cycleRun === undefined) {
    throw new PipelineError(
      'PIPELINE_CYCLE_NOT_STARTED',
      `The run has not started the cycle "${cycleName}"`,
      { cycleName }
    )
  }
  return cycleRun
}

import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import type { TPipelineRun, TPipelineRunResult } from './pipeline-run.types.js'

export function concludePipelineRun({
  workDirectory,
  branch,
  taskDirectory,
  cycles
}: TPipelineRun): TPipelineRunResult {
  return {
    outcome: cycles.at(-1)?.rounds.at(-1)?.outcome ?? NOT_FINISHED_ROUND_OUTCOME,
    workDirectory,
    ...(branch === undefined ? {} : { branch }),
    taskDirectory,
    cycles
  }
}

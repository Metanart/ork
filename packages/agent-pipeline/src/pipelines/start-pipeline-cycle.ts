import type {
  TPipelineRoundOutcome,
  TPipelineRun,
  TStartPipelineCycleOptions
} from './pipeline-run.types.js'

const APPROVED_ROUND_OUTCOME: TPipelineRoundOutcome = 'approved'

export function startPipelineCycle({
  pipelineRun,
  cycleName
}: TStartPipelineCycleOptions): TPipelineRun | undefined {
  const previousCycleRun = pipelineRun.cycles.at(-1)
  if (
    previousCycleRun !== undefined &&
    previousCycleRun.rounds.at(-1)?.outcome !== APPROVED_ROUND_OUTCOME
  ) {
    return undefined
  }
  return { ...pipelineRun, cycles: [...pipelineRun.cycles, { name: cycleName, rounds: [] }] }
}

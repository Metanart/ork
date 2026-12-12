import { findPipelineCycleRun } from './find-pipeline-cycle-run.js'
import type {
  TPipelineRoundOutcome,
  TShouldRepeatPipelineRoundOptions
} from './pipeline-run.types.js'

const REPEATED_ROUND_OUTCOME: TPipelineRoundOutcome = 'changes-required'

export function shouldRepeatPipelineRound({
  pipelineRun,
  cyclePreset
}: TShouldRepeatPipelineRoundOptions): boolean {
  const { rounds } = findPipelineCycleRun(pipelineRun, cyclePreset.name)
  const roundCountLimit = cyclePreset.limits['round-count']
  return (
    pipelineRun.stop === undefined &&
    rounds.at(-1)?.outcome === REPEATED_ROUND_OUTCOME &&
    (roundCountLimit === null || rounds.length < roundCountLimit.maximum)
  )
}

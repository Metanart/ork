import { findPipelineCycleRun } from './find-pipeline-cycle-run.js'
import type { TShouldRepeatPipelineRoundOptions } from './pipeline-run.types.js'

export function shouldRepeatPipelineRound({
  pipelineRun,
  cyclePreset
}: TShouldRepeatPipelineRoundOptions): boolean {
  const { rounds } = findPipelineCycleRun(pipelineRun, cyclePreset.name)
  const roundCountLimit = cyclePreset.limits['round-count']
  const lastRoundOutcome = rounds.at(-1)?.outcome
  return (
    pipelineRun.stop === undefined &&
    cyclePreset.nextRoundVerdicts.some((verdict) => verdict === lastRoundOutcome) &&
    (roundCountLimit === null || rounds.length < roundCountLimit.maximum)
  )
}

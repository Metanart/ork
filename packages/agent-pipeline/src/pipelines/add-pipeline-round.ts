import type { TAddPipelineRoundOptions, TPipelineRun } from './pipeline-run.types.js'

export function addPipelineRound({
  pipelineRun,
  cycleName,
  round
}: TAddPipelineRoundOptions): TPipelineRun {
  return {
    ...pipelineRun,
    cycles: pipelineRun.cycles.map((cycleRun) =>
      cycleRun.name === cycleName ? { ...cycleRun, rounds: [...cycleRun.rounds, round] } : cycleRun
    )
  }
}

import type { TTaskRounds, TTaskRoundsResult } from './round.types.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './round-outcomes.js'

export function concludeTaskRounds({ taskDirectory, rounds }: TTaskRounds): TTaskRoundsResult {
  return {
    outcome: rounds.at(-1)?.outcome ?? NOT_FINISHED_ROUND_OUTCOME,
    taskDirectory,
    rounds
  }
}

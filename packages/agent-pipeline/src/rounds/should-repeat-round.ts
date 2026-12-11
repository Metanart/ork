import type { TRoundOutcome, TShouldRepeatRoundOptions } from './round.types.js'

const REPEATED_ROUND_OUTCOME: TRoundOutcome = 'changes-required'

export function shouldRepeatRound({ rounds, roundLimit }: TShouldRepeatRoundOptions): boolean {
  return rounds.at(-1)?.outcome === REPEATED_ROUND_OUTCOME && rounds.length < roundLimit
}

import { describe, expect, it } from 'vitest'

import type { TRound, TRoundOutcome } from './round.types.js'
import { shouldRepeatRound } from './should-repeat-round.js'

const ROUND_LIMIT = 3

function createRounds(outcomes: readonly TRoundOutcome[]): TRound[] {
  return outcomes.map((outcome) => ({ outcome, sessions: [] }))
}

describe('shouldRepeatRound', () => {
  it('repeats the round after the reviewer required changes', () => {
    expect(
      shouldRepeatRound({ rounds: createRounds(['changes-required']), roundLimit: ROUND_LIMIT })
    ).toBe(true)
  })

  it('repeats the round while the limit of rounds is not reached', () => {
    expect(
      shouldRepeatRound({
        rounds: createRounds(['changes-required', 'changes-required']),
        roundLimit: ROUND_LIMIT
      })
    ).toBe(true)
  })

  it('does not repeat the round at the limit of rounds', () => {
    expect(
      shouldRepeatRound({
        rounds: createRounds(['changes-required', 'changes-required', 'changes-required']),
        roundLimit: ROUND_LIMIT
      })
    ).toBe(false)
  })

  it('does not repeat the round after the reviewer approved the work', () => {
    expect(
      shouldRepeatRound({
        rounds: createRounds(['changes-required', 'approved']),
        roundLimit: ROUND_LIMIT
      })
    ).toBe(false)
  })

  it('does not repeat a round that was not finished', () => {
    expect(
      shouldRepeatRound({ rounds: createRounds(['not-finished']), roundLimit: ROUND_LIMIT })
    ).toBe(false)
  })

  it('repeats nothing when there was no round', () => {
    expect(shouldRepeatRound({ rounds: [], roundLimit: ROUND_LIMIT })).toBe(false)
  })
})

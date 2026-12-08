import { describe, expect, it } from 'vitest'

import { estimateStepsLeft } from './estimate-steps-left.js'
import type { TSessionUsage } from './stop-warning.types.js'

const USAGE: TSessionUsage = {
  stepNumber: 0,
  tokenCount: 0,
  lastStepTokenCount: 0,
  elapsedMilliseconds: 0
}

describe('estimateStepsLeft', () => {
  it('counts the steps left by the step limit, the current step included', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'stepNumber', maximum: 30 },
      { ...USAGE, stepNumber: 24 }
    )

    expect(stepsLeft).toBe(6)
  })

  it('divides the tokens left by the tokens of the last step', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'tokenCount', maximum: 600_000 },
      { ...USAGE, stepNumber: 20, tokenCount: 450_000, lastStepTokenCount: 50_000 }
    )

    expect(stepsLeft).toBe(3)
  })

  it('counts only the whole steps that the tokens left pay for', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'tokenCount', maximum: 600_000 },
      { ...USAGE, stepNumber: 20, tokenCount: 450_000, lastStepTokenCount: 40_000 }
    )

    expect(stepsLeft).toBe(3)
  })

  it('counts the current step when the tokens left pay for less than one step', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'tokenCount', maximum: 600_000 },
      { ...USAGE, stepNumber: 20, tokenCount: 590_000, lastStepTokenCount: 50_000 }
    )

    expect(stepsLeft).toBe(1)
  })

  it('gives no estimate by tokens before a step used any', () => {
    const stepsLeft = estimateStepsLeft({ measure: 'tokenCount', maximum: 600_000 }, USAGE)

    expect(stepsLeft).toBeUndefined()
  })

  it('divides the time left by the average step so far', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'elapsedMilliseconds', maximum: 1_800_000 },
      { ...USAGE, stepNumber: 12, elapsedMilliseconds: 1_440_000 }
    )

    expect(stepsLeft).toBe(3)
  })

  it('counts only the whole average steps that fit in the time left', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'elapsedMilliseconds', maximum: 1_800_000 },
      { ...USAGE, stepNumber: 10, elapsedMilliseconds: 1_400_000 }
    )

    expect(stepsLeft).toBe(2)
  })

  it('gives no estimate by time before the first step ended', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'elapsedMilliseconds', maximum: 1_800_000 },
      USAGE
    )

    expect(stepsLeft).toBeUndefined()
  })

  it('gives no estimate by time while the steps took no time', () => {
    const stepsLeft = estimateStepsLeft(
      { measure: 'elapsedMilliseconds', maximum: 1_800_000 },
      { ...USAGE, stepNumber: 3 }
    )

    expect(stepsLeft).toBeUndefined()
  })
})

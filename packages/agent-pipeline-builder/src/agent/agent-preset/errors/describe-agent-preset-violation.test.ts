import { describe, expect, it } from 'vitest'

import { describeAgentPresetViolation } from './describe-agent-preset-violation.js'

describe('describeAgentPresetViolation', () => {
  it('names the place, the value and the allowed values of a value that is not allowed', () => {
    const description = describeAgentPresetViolation({
      code: 'value-not-allowed',
      path: ['limitRules', 0, 'mode'],
      value: 'pause',
      allowedValues: ['stop']
    })

    expect(description).toBe('limitRules.0.mode: "pause" is not among [stop]')
  })

  it('names the place of a value that is missing', () => {
    const description = describeAgentPresetViolation({
      code: 'value-missing',
      path: ['limitRules', 0, 'stopHandlers', 1, 'gracePeriodMilliseconds']
    })

    expect(description).toBe('limitRules.0.stopHandlers.1.gracePeriodMilliseconds: is missing')
  })

  it('names the place and the value of a number that is not whole', () => {
    const description = describeAgentPresetViolation({
      code: 'number-not-whole',
      path: ['limitRules', 0, 'value'],
      value: 1.5
    })

    expect(description).toBe('limitRules.0.value: 1.5 is not a whole number')
  })

  it('names the place, the value and the range of a number that is out of range', () => {
    const description = describeAgentPresetViolation({
      code: 'number-out-of-range',
      path: ['limitRules', 0, 'thresholdHandlers', 1, 'thresholdPercent'],
      value: 150,
      minimum: 1,
      maximum: 99
    })

    expect(description).toBe(
      'limitRules.0.thresholdHandlers.1.thresholdPercent: 150 is not within 1..99'
    )
  })
})

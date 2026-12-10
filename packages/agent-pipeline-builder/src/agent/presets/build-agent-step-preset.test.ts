import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('builds the setting of every step limit from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: {
        limits: {
          duration: 600_000,
          'token-count': 250_000,
          cost: 1_000_000,
          'tool-call-count': 20,
          'input-token-count': 200_000,
          'output-token-count': 16_000
        }
      }
    })

    expect(agentPreset.step.limits).toStrictEqual({
      duration: { maximum: 600_000, unit: 'millisecond', stopEffect: 'interrupt' },
      'token-count': { maximum: 250_000, unit: 'token', stopEffect: 'truncate-answer' },
      cost: { maximum: 1_000_000, unit: 'microdollar', stopEffect: 'end-after-tool-call' },
      'tool-call-count': { maximum: 20, unit: 'count', stopEffect: 'end-after-tool-call' },
      'input-token-count': { maximum: 200_000, unit: 'token', stopEffect: 'interrupt' },
      'output-token-count': { maximum: 16_000, unit: 'token', stopEffect: 'truncate-answer' }
    })
  })

  it('keeps a step limit switched off when the definition does not set it', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'output-token-count': 16_000 } }
    })

    expect(agentPreset.step.limits.duration).toBeNull()
  })

  it('uses the stop effect that the definition gives a step limit instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: {
        limits: { 'tool-call-count': 20 },
        limitStopEffects: { 'tool-call-count': 'skip-tool-call' }
      }
    })

    expect(agentPreset.step.limits['tool-call-count']).toStrictEqual({
      maximum: 20,
      unit: 'count',
      stopEffect: 'skip-tool-call'
    })
  })

  it('keeps a step limit switched off when the definition gives it only a stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limitStopEffects: { duration: 'end-after-tool-call' } }
    })

    expect(agentPreset.step.limits.duration).toBeNull()
  })
})

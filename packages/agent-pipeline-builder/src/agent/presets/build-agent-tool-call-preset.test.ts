import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('builds the setting of every tool call limit from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: {
        limits: {
          duration: 300_000,
          'token-count': 500_000,
          cost: 2_000_000,
          'tool-result-token-count': 10_000
        }
      }
    })

    expect(agentPreset.toolCall.limits).toStrictEqual({
      duration: { maximum: 300_000, unit: 'millisecond', stopEffect: 'interrupt' },
      'token-count': { maximum: 500_000, unit: 'token', stopEffect: 'interrupt' },
      cost: { maximum: 2_000_000, unit: 'microdollar', stopEffect: 'interrupt' },
      'tool-result-token-count': {
        maximum: 10_000,
        unit: 'token',
        stopEffect: 'truncate-tool-result'
      }
    })
  })

  it('keeps the default maximum of a tool call limit that the definition does not set', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limits: { duration: 300_000 } }
    })

    expect(agentPreset.toolCall.limits['tool-result-token-count']).toStrictEqual({
      maximum: 20_000,
      unit: 'token',
      stopEffect: 'truncate-tool-result'
    })
  })

  it('switches off a default tool call limit that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limits: { duration: null } }
    })

    expect(agentPreset.toolCall.limits.duration).toBeNull()
  })

  it('uses the stop effect that the definition gives a tool call limit instead of the default one', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limitStopEffects: { 'tool-result-token-count': 'interrupt' } }
    })

    expect(agentPreset.toolCall.limits['tool-result-token-count']).toStrictEqual({
      maximum: 20_000,
      unit: 'token',
      stopEffect: 'interrupt'
    })
  })
})

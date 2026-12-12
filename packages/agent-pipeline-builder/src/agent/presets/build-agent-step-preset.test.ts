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

  it.each([
    { role: 'developer', expectedMaximum: 160_000 },
    { role: 'reviewer', expectedMaximum: 120_000 },
    { role: 'architect', expectedMaximum: 160_000 },
    { role: 'manager', expectedMaximum: 80_000 }
  ] as const)(
    'limits the size of the conversation that a step of the $role receives by default',
    ({ role, expectedMaximum }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(agentPreset.step.limits['input-token-count']).toStrictEqual({
        maximum: expectedMaximum,
        unit: 'token',
        stopEffect: 'interrupt'
      })
    }
  )

  it('uses the step limit of the definition instead of the step limit of the role', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'input-token-count': 300_000 } }
    })

    expect(agentPreset.step.limits['input-token-count']?.maximum).toBe(300_000)
  })

  it('switches off the step limit of the role that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { 'input-token-count': null } }
    })

    expect(agentPreset.step.limits['input-token-count']).toBeNull()
  })

  it('keeps the step limit of the role when the definition sets another step limit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limits: { duration: 300_000 } }
    })

    expect(agentPreset.step.limits['input-token-count']?.maximum).toBe(160_000)
  })

  it('uses the stop effect that the definition gives the step limit of the role', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      step: { limitStopEffects: { 'input-token-count': 'end-after-tool-call' } }
    })

    expect(agentPreset.step.limits['input-token-count']).toStrictEqual({
      maximum: 160_000,
      unit: 'token',
      stopEffect: 'end-after-tool-call'
    })
  })
})

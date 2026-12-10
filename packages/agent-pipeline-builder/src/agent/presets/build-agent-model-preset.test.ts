import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('builds the whole model from the definition', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      model: {
        name: 'main-model',
        fallbackNames: ['first-fallback-model', 'second-fallback-model'],
        effort: 'high',
        temperature: 0.2
      }
    })

    expect(agentPreset.model).toStrictEqual({
      name: 'main-model',
      fallbackNames: ['first-fallback-model', 'second-fallback-model'],
      effort: 'high',
      temperature: 0.2
    })
  })

  it('fills the model fields that the definition leaves out with their defaults', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { name: 'main-model' } })

    expect(agentPreset.model).toStrictEqual({
      name: 'main-model',
      fallbackNames: [],
      effort: 'medium',
      temperature: null
    })
  })

  it.each([
    { role: 'developer', expectedEffort: 'medium' },
    { role: 'reviewer', expectedEffort: 'high' },
    { role: 'architect', expectedEffort: 'high' },
    { role: 'manager', expectedEffort: 'medium' }
  ] as const)('gives the model of the $role its default effort', ({ role, expectedEffort }) => {
    const agentPreset = buildAgentPreset({ role })

    expect(agentPreset.model.effort).toBe(expectedEffort)
  })

  it('uses the model effort of the definition instead of the effort of the role', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', model: { effort: 'low' } })

    expect(agentPreset.model.effort).toBe('low')
  })

  it('switches off the model effort of the role that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', model: { effort: null } })

    expect(agentPreset.model.effort).toBeNull()
  })

  it('builds a model without a name when the definition gives only the effort', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { effort: 'low' } })

    expect(agentPreset.model).toStrictEqual({
      name: null,
      fallbackNames: [],
      effort: 'low',
      temperature: null
    })
  })

  it('keeps a model temperature of zero', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { temperature: 0 } })

    expect(agentPreset.model.temperature).toBe(0)
  })
})

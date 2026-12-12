import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from './build-agent-preset.js'

const MODEL_NAME_BY_TIER = { strong: 'strong-model', balanced: 'balanced-model' } as const

describe('buildAgentPreset', () => {
  it('builds the whole model from the definition', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      model: {
        name: 'main-model',
        tier: 'fast',
        fallbackNames: ['first-fallback-model', 'second-fallback-model'],
        effort: 'high',
        temperature: 0.2
      }
    })

    expect(agentPreset.model).toStrictEqual({
      name: 'main-model',
      tier: 'fast',
      fallbackNames: ['first-fallback-model', 'second-fallback-model'],
      effort: 'high',
      temperature: 0.2
    })
  })

  it('fills the model fields that the definition leaves out with their defaults', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { name: 'main-model' } })

    expect(agentPreset.model).toStrictEqual({
      name: 'main-model',
      tier: 'balanced',
      fallbackNames: [],
      effort: 'medium',
      temperature: null
    })
  })

  it.each([
    { role: 'developer', expectedTier: 'balanced' },
    { role: 'reviewer', expectedTier: 'strong' },
    { role: 'architect', expectedTier: 'strong' },
    { role: 'manager', expectedTier: 'balanced' }
  ] as const)('gives the model of the $role its default tier', ({ role, expectedTier }) => {
    const agentPreset = buildAgentPreset({ role })

    expect(agentPreset.model.tier).toBe(expectedTier)
  })

  it('uses the model tier of the definition instead of the tier of the role', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', model: { tier: 'fast' } })

    expect(agentPreset.model.tier).toBe('fast')
  })

  it('switches off the model tier of the role that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({ role: 'architect', model: { tier: null } })

    expect(agentPreset.model.tier).toBeNull()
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
      tier: 'balanced',
      fallbackNames: [],
      effort: 'low',
      temperature: null
    })
  })

  it('keeps a model temperature of zero', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', model: { temperature: 0 } })

    expect(agentPreset.model.temperature).toBe(0)
  })

  it('names the model of a role by the tier of the role', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect' },
      { modelNameByTier: MODEL_NAME_BY_TIER }
    )

    expect(agentPreset.model.name).toBe('strong-model')
  })

  it('names the model by the tier that the definition gives', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect', model: { tier: 'balanced' } },
      { modelNameByTier: MODEL_NAME_BY_TIER }
    )

    expect(agentPreset.model.name).toBe('balanced-model')
  })

  it('keeps the tier of a model that is named by its tier', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect' },
      { modelNameByTier: MODEL_NAME_BY_TIER }
    )

    expect(agentPreset.model.tier).toBe('strong')
  })

  it('uses the model name of the definition instead of the model name of its tier', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect', model: { name: 'main-model' } },
      { modelNameByTier: MODEL_NAME_BY_TIER }
    )

    expect(agentPreset.model.name).toBe('main-model')
  })

  it('builds a model without a name when its tier has no model name', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect', model: { tier: 'fast' } },
      { modelNameByTier: MODEL_NAME_BY_TIER }
    )

    expect(agentPreset.model.name).toBeNull()
  })

  it('builds a model without a name when its tier is switched off', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect', model: { tier: null } },
      { modelNameByTier: MODEL_NAME_BY_TIER }
    )

    expect(agentPreset.model.name).toBeNull()
  })
})

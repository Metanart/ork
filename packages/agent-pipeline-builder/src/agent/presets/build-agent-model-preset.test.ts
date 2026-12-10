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
      effort: null,
      temperature: null
    })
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

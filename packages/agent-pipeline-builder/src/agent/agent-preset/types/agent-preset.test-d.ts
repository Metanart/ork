import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentPresetDefinition } from './agent-preset.types.js'

describe('TAgentPresetDefinition', () => {
  it('accepts a specialization that the role allows', () => {
    expectTypeOf<{
      readonly name: string
      readonly role: 'architect'
      readonly specializations: readonly ['backend', 'database']
      readonly model: 'anthropic/claude-opus-5-5'
    }>().toExtend<TAgentPresetDefinition>()
  })

  it('rejects a specialization that the role does not allow', () => {
    expectTypeOf<{
      readonly name: string
      readonly role: 'architect'
      readonly specializations: readonly ['ui']
      readonly model: 'anthropic/claude-opus-5-5'
    }>().not.toExtend<TAgentPresetDefinition>()
  })

  it('accepts a manager without a specialization', () => {
    expectTypeOf<{
      readonly name: string
      readonly role: 'manager'
      readonly specializations: readonly []
      readonly model: 'anthropic/claude-opus-5-5'
    }>().toExtend<TAgentPresetDefinition>()
  })

  it('rejects a manager with a specialization', () => {
    expectTypeOf<{
      readonly name: string
      readonly role: 'manager'
      readonly specializations: readonly ['backend']
      readonly model: 'anthropic/claude-opus-5-5'
    }>().not.toExtend<TAgentPresetDefinition>()
  })

  it('rejects a value that a setting does not allow', () => {
    expectTypeOf<{
      readonly name: string
      readonly role: 'developer'
      readonly specializations: readonly ['backend']
      readonly model: 'anthropic/claude-opus-5-5'
      readonly settings: { readonly promptCacheLifetimeMinutes: 30 }
    }>().not.toExtend<TAgentPresetDefinition>()
  })
})

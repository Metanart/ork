import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentPresetDefinition } from './agent-preset.types.js'

describe('TAgentPresetDefinition', () => {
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

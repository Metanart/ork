import { describe, expectTypeOf, it } from 'vitest'

import type {
  TAgentPresetDefinition,
  TAgentPresetDefinitionModelName
} from './agent-presets.types.js'
import { mergeAgentPresetDefinitions } from './merge-agent-preset-definitions.js'

describe('mergeAgentPresetDefinitions', () => {
  it('gives the merged definition the model names of the role and of the author', () => {
    const roleDefinition: TAgentPresetDefinition<'role-model'> = { role: 'developer' }
    const authorDefinition: TAgentPresetDefinition<'author-model'> = { role: 'developer' }

    expectTypeOf(mergeAgentPresetDefinitions(roleDefinition, authorDefinition)).toEqualTypeOf<
      TAgentPresetDefinition<'role-model' | 'author-model'>
    >()
  })
})

describe('TAgentPresetDefinitionModelName', () => {
  it('reads the model name and the fallback model names of a definition', () => {
    expectTypeOf<
      TAgentPresetDefinitionModelName<{
        readonly role: 'developer'
        readonly model: {
          readonly name: 'main-model'
          readonly fallbackNames: readonly ['first-fallback-model', 'second-fallback-model']
        }
      }>
    >().toEqualTypeOf<'main-model' | 'first-fallback-model' | 'second-fallback-model'>()
  })

  it('reads no model name from a definition without a model', () => {
    expectTypeOf<
      TAgentPresetDefinitionModelName<{ readonly role: 'developer' }>
    >().toEqualTypeOf<never>()
  })

  it('reads no model name from a definition whose model has no names', () => {
    expectTypeOf<
      TAgentPresetDefinitionModelName<{
        readonly role: 'developer'
        readonly model: { readonly effort: 'medium' }
      }>
    >().toEqualTypeOf<never>()
  })

  it('reads the model names of every definition of a union', () => {
    expectTypeOf<
      TAgentPresetDefinitionModelName<
        | { readonly role: 'developer'; readonly model: { readonly name: 'developer-model' } }
        | { readonly role: 'reviewer'; readonly model: { readonly name: 'reviewer-model' } }
        | { readonly role: 'manager' }
      >
    >().toEqualTypeOf<'developer-model' | 'reviewer-model'>()
  })

  it('reads the list of the author from the type of a definition', () => {
    expectTypeOf<
      TAgentPresetDefinitionModelName<TAgentPresetDefinition<'main-model' | 'fallback-model'>>
    >().toEqualTypeOf<'main-model' | 'fallback-model'>()
  })
})

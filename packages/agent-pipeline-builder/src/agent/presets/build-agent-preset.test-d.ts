import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentPreset, TAgentPresetDefinition } from './agent-presets.types.js'
import { buildAgentPreset } from './build-agent-preset.js'

type TTestModelName = 'main-model' | 'fallback-model'

describe('buildAgentPreset', () => {
  it('rejects the reference as a document kind that the agent writes', () => {
    // @ts-expect-error
    buildAgentPreset({ role: 'developer', writtenDocumentKinds: ['reference'] })
  })

  it('rejects an unknown capability', () => {
    // @ts-expect-error
    buildAgentPreset({ role: 'developer', capabilities: ['use-network'] })
  })

  it('rejects a model name outside the list of the author', () => {
    buildAgentPreset<TTestModelName>({
      role: 'developer',
      // @ts-expect-error
      model: { name: 'unknown-model' }
    })
  })

  it('rejects a fallback model name outside the list of the author', () => {
    buildAgentPreset<TTestModelName>({
      role: 'developer',
      // @ts-expect-error
      model: { name: 'main-model', fallbackNames: ['unknown-model'] }
    })
  })

  it('keeps the list of the author in the model names of the built preset', () => {
    const agentPreset = buildAgentPreset<TTestModelName>({
      role: 'developer',
      model: { name: 'main-model', fallbackNames: ['fallback-model'] }
    })

    expectTypeOf(agentPreset.model.name).toEqualTypeOf<TTestModelName | null>()
    expectTypeOf(agentPreset.model.fallbackNames).toEqualTypeOf<readonly TTestModelName[]>()
  })

  it('takes the list of the author from the type of the definition', () => {
    const definition: TAgentPresetDefinition<TTestModelName> = {
      role: 'developer',
      model: { name: 'main-model' }
    }

    expectTypeOf(buildAgentPreset(definition)).toEqualTypeOf<TAgentPreset<TTestModelName>>()
  })

  it('builds a preset with any string as a model name when the author gives no list', () => {
    const agentPreset = buildAgentPreset({ role: 'developer' })

    expectTypeOf(agentPreset.model.name).toEqualTypeOf<string | null>()
  })

  it('rejects a model name outside the list of the author in the model names by tier', () => {
    buildAgentPreset<TTestModelName>(
      { role: 'developer' },
      // @ts-expect-error
      { modelNameByTier: { strong: 'unknown-model' } }
    )
  })

  it('adds the model names by tier to the model name of the built preset', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { modelNameByTier: { strong: 'strong-model', balanced: 'balanced-model' } }
    )

    expectTypeOf(agentPreset.model.name).toEqualTypeOf<'strong-model' | 'balanced-model' | null>()
  })
})

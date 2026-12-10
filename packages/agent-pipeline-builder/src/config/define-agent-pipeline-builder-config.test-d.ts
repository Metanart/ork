import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentPreset } from '../agent/presets/agent-presets.types.js'

import { buildAgentPresetsFromConfig } from './build-agent-presets-from-config.js'
import { defineAgentPipelineBuilderConfig } from './define-agent-pipeline-builder-config.js'

type TTestModelName = 'main-model' | 'fallback-model'

describe('defineAgentPipelineBuilderConfig', () => {
  it('rejects a model name outside the list of the author in a listed agent preset', () => {
    defineAgentPipelineBuilderConfig<TTestModelName>({
      agentPresets: {
        // @ts-expect-error
        reviewer: { role: 'reviewer', model: { name: 'unknown-model' } }
      }
    })
  })

  it('rejects a model name outside the list of the author in a role preset', () => {
    defineAgentPipelineBuilderConfig<TTestModelName>({
      rolePresets: {
        // @ts-expect-error
        reviewer: { model: { name: 'unknown-model' } }
      }
    })
  })

  it('rejects a model name outside the list of the author in the build options', () => {
    defineAgentPipelineBuilderConfig<TTestModelName>({
      // @ts-expect-error
      buildOptions: { modelNameByTier: { strong: 'unknown-model' } }
    })
  })

  it('rejects a role in a role preset', () => {
    defineAgentPipelineBuilderConfig({
      rolePresets: {
        // @ts-expect-error
        reviewer: { role: 'developer' }
      }
    })
  })

  it('rejects a role preset of an unknown role', () => {
    defineAgentPipelineBuilderConfig({
      rolePresets: {
        // @ts-expect-error
        tester: {}
      }
    })
  })

  it('rejects the document kind forms in the build options, where they would be given twice', () => {
    defineAgentPipelineBuilderConfig({
      // @ts-expect-error
      buildOptions: { documentKindForms: { report: { purpose: 'A custom purpose.' } } }
    })
  })

  it('rejects a form of the reference, which has no form', () => {
    defineAgentPipelineBuilderConfig({
      documentKindForms: {
        // @ts-expect-error
        reference: { purpose: 'A custom purpose.' }
      }
    })
  })

  it('rejects a form of an unknown document kind', () => {
    defineAgentPipelineBuilderConfig({
      documentKindForms: {
        // @ts-expect-error
        memo: { purpose: 'A custom purpose.' }
      }
    })
  })
})

describe('buildAgentPresetsFromConfig', () => {
  it('keeps the list of the author in the model names of the built presets', () => {
    const config = defineAgentPipelineBuilderConfig<TTestModelName>({})

    expectTypeOf(buildAgentPresetsFromConfig(config)).toEqualTypeOf<
      Readonly<Record<string, TAgentPreset<TTestModelName>>>
    >()
  })
})

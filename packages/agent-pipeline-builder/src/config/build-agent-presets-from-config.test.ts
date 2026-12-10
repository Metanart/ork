import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../agent/presets/build-agent-preset.js'

import { buildAgentPresetsFromConfig } from './build-agent-presets-from-config.js'

describe('buildAgentPresetsFromConfig', () => {
  it('builds the preset of every role when the config lists no agent presets', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({})

    expect(agentPresetByName).toStrictEqual({
      developer: buildAgentPreset({ role: 'developer' }),
      reviewer: buildAgentPreset({ role: 'reviewer' }),
      architect: buildAgentPreset({ role: 'architect' }),
      manager: buildAgentPreset({ role: 'manager' })
    })
  })

  it('applies the role preset of the config to the preset of the role', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      rolePresets: { developer: { step: { limits: { 'input-token-count': 200_000 } } } }
    })

    expect(agentPresetByName['developer']).toStrictEqual(
      buildAgentPreset({ role: 'developer', step: { limits: { 'input-token-count': 200_000 } } })
    )
  })

  it('keeps the preset of a role that the config gives no role preset', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      rolePresets: { developer: { step: { limits: { 'input-token-count': 200_000 } } } }
    })

    expect(agentPresetByName['reviewer']).toStrictEqual(buildAgentPreset({ role: 'reviewer' }))
  })

  it('uses the capabilities of the role preset of the config instead of the default ones of the role', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      rolePresets: { reviewer: { capabilities: ['read-files'] } }
    })

    expect(agentPresetByName['reviewer']).toStrictEqual(
      buildAgentPreset({ role: 'reviewer', capabilities: ['read-files'] })
    )
  })

  it('builds only the listed agent presets under their names', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'frontend-developer': { role: 'developer', specialization: 'frontend' },
        reviewer: { role: 'reviewer' }
      }
    })

    expect(agentPresetByName).toStrictEqual({
      'frontend-developer': buildAgentPreset({ role: 'developer', specialization: 'frontend' }),
      reviewer: buildAgentPreset({ role: 'reviewer' })
    })
  })

  it('builds no agent presets from an empty list', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({ agentPresets: {} })

    expect(agentPresetByName).toStrictEqual({})
  })

  it('applies the role preset of the config to a listed agent preset of the role', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      rolePresets: { developer: { model: { effort: 'high' } } },
      agentPresets: { 'frontend-developer': { role: 'developer', specialization: 'frontend' } }
    })

    expect(agentPresetByName['frontend-developer']).toStrictEqual(
      buildAgentPreset({ role: 'developer', specialization: 'frontend', model: { effort: 'high' } })
    )
  })

  it('uses the definition of a listed agent preset instead of the role preset of the config', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      rolePresets: { developer: { model: { effort: 'high' } } },
      agentPresets: { 'frontend-developer': { role: 'developer', model: { effort: 'low' } } }
    })

    expect(agentPresetByName['frontend-developer']).toStrictEqual(
      buildAgentPreset({ role: 'developer', model: { effort: 'low' } })
    )
  })

  it('merges the limits of the role preset of the config and of a listed agent preset by limit', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      rolePresets: { developer: { session: { limits: { 'agent-step-count': 150 } } } },
      agentPresets: {
        'frontend-developer': { role: 'developer', session: { limits: { duration: 3_600_000 } } }
      }
    })

    expect(agentPresetByName['frontend-developer']).toStrictEqual(
      buildAgentPreset({
        role: 'developer',
        session: { limits: { 'agent-step-count': 150, duration: 3_600_000 } }
      })
    )
  })

  it('applies the build options of the config to every agent preset', () => {
    const buildOptions = {
      modelNameByTier: { strong: 'strong-model', balanced: 'balanced-model' }
    } as const

    const agentPresetByName = buildAgentPresetsFromConfig({
      buildOptions,
      agentPresets: { developer: { role: 'developer' }, architect: { role: 'architect' } }
    })

    expect(agentPresetByName).toStrictEqual({
      developer: buildAgentPreset({ role: 'developer' }, buildOptions),
      architect: buildAgentPreset({ role: 'architect' }, buildOptions)
    })
  })

  it('describes the documents of every agent preset by the document kind forms of the config', () => {
    const documentKindForms = { report: { purpose: 'A custom purpose.' } } as const

    const agentPresetByName = buildAgentPresetsFromConfig({
      documentKindForms,
      agentPresets: { developer: { role: 'developer' } }
    })

    expect(agentPresetByName['developer']).toStrictEqual(
      buildAgentPreset({ role: 'developer' }, { documentKindForms })
    )
  })

  it('applies the build options of the config together with its document kind forms', () => {
    const documentKindForms = { report: { purpose: 'A custom purpose.' } } as const
    const buildOptions = { roleInstructions: { developer: 'Custom developer instructions.' } }

    const agentPresetByName = buildAgentPresetsFromConfig({
      buildOptions,
      documentKindForms,
      agentPresets: { developer: { role: 'developer' } }
    })

    expect(agentPresetByName['developer']).toStrictEqual(
      buildAgentPreset({ role: 'developer' }, { ...buildOptions, documentKindForms })
    )
  })

  it('rejects a config with a number outside its range and builds nothing', () => {
    const config = {
      agentPresets: {
        developer: {
          role: 'developer',
          session: { notices: { 'warn-before-stop': { thresholdRatio: 90 } } }
        }
      }
    } as const

    expect(() => buildAgentPresetsFromConfig(config)).toThrowError(
      expect.objectContaining({
        code: 'invalid-config',
        problems: [
          expect.objectContaining({
            path: [
              'agentPresets',
              'developer',
              'session',
              'notices',
              'warn-before-stop',
              'thresholdRatio'
            ],
            code: 'too_big'
          })
        ]
      })
    )
  })
})

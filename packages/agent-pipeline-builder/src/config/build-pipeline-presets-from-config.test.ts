import { describe, expect, it } from 'vitest'

import { buildPipelinePreset } from '../pipeline/presets/build-pipeline-preset.js'

import { buildAgentPresetsFromConfig } from './build-agent-presets-from-config.js'
import { buildPipelinePresetsFromConfig } from './build-pipeline-presets-from-config.js'

const DESIGN_CYCLE_DEFINITION = {
  name: 'design',
  round: {
    steps: {
      work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const

const FRONTEND_DEVELOP_CYCLE_DEFINITION = {
  name: 'develop',
  round: {
    steps: {
      work: { agentPresetName: 'frontend-developer', resultDocumentKind: 'report' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const

describe('buildPipelinePresetsFromConfig', () => {
  it('builds every pipeline preset of the config under its name on the agent presets of the config', () => {
    const config = {
      agentPresets: {
        'frontend-developer': { role: 'developer', specialization: 'frontend' },
        architect: { role: 'architect' },
        reviewer: { role: 'reviewer' }
      },
      pipelinePresets: {
        'develop-and-review': { cycles: [FRONTEND_DEVELOP_CYCLE_DEFINITION] },
        'design-then-develop': {
          cycles: [
            DESIGN_CYCLE_DEFINITION,
            {
              ...FRONTEND_DEVELOP_CYCLE_DEFINITION,
              givenDocuments: [{ cycleName: 'design', stepKind: 'work' }]
            }
          ]
        }
      }
    } as const

    const pipelinePresetByName = buildPipelinePresetsFromConfig(config)

    const agentPresetByName = buildAgentPresetsFromConfig(config)
    expect(pipelinePresetByName).toStrictEqual({
      'develop-and-review': buildPipelinePreset(
        config.pipelinePresets['develop-and-review'],
        agentPresetByName
      ),
      'design-then-develop': buildPipelinePreset(
        config.pipelinePresets['design-then-develop'],
        agentPresetByName
      )
    })
  })

  it('builds the pipeline presets on the presets of the roles when the config lists no agent presets', () => {
    const config = {
      pipelinePresets: { 'design-and-review': { cycles: [DESIGN_CYCLE_DEFINITION] } }
    }

    const pipelinePresetByName = buildPipelinePresetsFromConfig(config)

    expect(pipelinePresetByName).toStrictEqual({
      'design-and-review': buildPipelinePreset(
        config.pipelinePresets['design-and-review'],
        buildAgentPresetsFromConfig({})
      )
    })
  })

  it('builds no pipeline presets when the config lists none', () => {
    const pipelinePresetByName = buildPipelinePresetsFromConfig({
      agentPresets: { reviewer: { role: 'reviewer' } }
    })

    expect(pipelinePresetByName).toStrictEqual({})
  })

  it('rejects a config with a number outside its range and builds nothing', () => {
    const config = {
      pipelinePresets: {
        'design-and-review': { limits: { cost: 0 }, cycles: [DESIGN_CYCLE_DEFINITION] }
      }
    }

    expect(() => buildPipelinePresetsFromConfig(config)).toThrowError(
      expect.objectContaining({
        code: 'invalid-config',
        problems: [
          expect.objectContaining({
            path: ['pipelinePresets', 'design-and-review', 'limits', 'cost'],
            code: 'too_small'
          })
        ]
      })
    )
  })

  it('names the pipeline preset in the error of a step whose agent preset is not in the config', () => {
    const config = {
      agentPresets: { reviewer: { role: 'reviewer' } },
      pipelinePresets: { 'develop-and-review': { cycles: [FRONTEND_DEVELOP_CYCLE_DEFINITION] } }
    } as const

    expect(() => buildPipelinePresetsFromConfig(config)).toThrowError(
      expect.objectContaining({
        code: 'pipeline-agent-preset-not-found',
        details: {
          pipelinePresetName: 'develop-and-review',
          cycleName: 'develop',
          stepKind: 'work',
          agentPresetName: 'frontend-developer'
        }
      })
    )
  })
})

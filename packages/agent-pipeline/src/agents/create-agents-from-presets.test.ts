import { describe, expect, it } from 'vitest'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets
} from '@metanart/agent-pipeline-builder'

import { AgentAdapterError } from './agent-adapter-error.js'
import { createAgentsFromPresets } from './create-agents-from-presets.js'

const documentKindPresetByKind = buildDocumentKindPresets()

const MODEL_NAME_BY_TIER = {
  balanced: 'test-provider/balanced-model',
  strong: 'test-provider/strong-model'
}

describe('createAgentsFromPresets', () => {
  it('creates one agent for each preset under the name of the preset', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'chief-architect': { role: 'architect' }
      },
      buildOptions: { modelNameByTier: MODEL_NAME_BY_TIER }
    })

    const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

    expect(Object.entries(agentByName).map(([agentName, agent]) => [agentName, agent.id])).toEqual([
      ['backend-developer', 'backend-developer'],
      ['chief-architect', 'chief-architect']
    ])
  })

  it('gives each agent the instructions of its own preset', async () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'chief-architect': { role: 'architect' }
      },
      buildOptions: { modelNameByTier: MODEL_NAME_BY_TIER }
    })

    const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

    expect(await agentByName['chief-architect']?.getInstructions()).toEqual(
      expect.stringContaining(String(agentPresetByName['chief-architect']?.instructions))
    )
  })

  it('asks the model resolver for the model of each preset', () => {
    const requestedModelNames: string[] = []
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'chief-architect': { role: 'architect' }
      },
      buildOptions: { modelNameByTier: MODEL_NAME_BY_TIER }
    })

    createAgentsFromPresets({
      agentPresetByName,
      documentKindPresetByKind,
      resolveModel: (modelName) => {
        requestedModelNames.push(modelName)
        return modelName
      }
    })

    expect(requestedModelNames).toEqual([
      'test-provider/balanced-model',
      'test-provider/strong-model'
    ])
  })

  it('names the preset that has no model', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'chief-architect': { role: 'architect' }
      },
      buildOptions: { modelNameByTier: { balanced: 'test-provider/balanced-model' } }
    })

    const createAgents = (): unknown =>
      createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

    expect(createAgents).toThrowError(AgentAdapterError)
    expect(createAgents).toThrowError(
      expect.objectContaining({
        code: 'MODEL_NAME_MISSING',
        details: { agentPresetName: 'chief-architect' }
      })
    )
  })

  it('creates no agent when there is no preset', () => {
    expect(createAgentsFromPresets({ agentPresetByName: {}, documentKindPresetByKind })).toEqual({})
  })
})

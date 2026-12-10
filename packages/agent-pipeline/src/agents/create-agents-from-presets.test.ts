import { describe, expect, it } from 'vitest'

import { buildAgentPresetsFromConfig } from '@metanart/agent-pipeline-builder'

import { AgentAdapterError } from './agent-adapter-error.js'
import { createAgentsFromPresets } from './create-agents-from-presets.js'

const MODEL_NAME_BY_TIER = {
  balanced: 'test-provider/balanced-model',
  strong: 'test-provider/strong-model'
}

describe('createAgentsFromPresets', () => {
  it('creates one agent for each preset under the name of the preset', () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'strict-reviewer': { role: 'reviewer' }
      },
      buildOptions: { modelNameByTier: MODEL_NAME_BY_TIER }
    })

    const agentByName = createAgentsFromPresets({ agentPresetByName })

    expect(Object.entries(agentByName).map(([agentName, agent]) => [agentName, agent.id])).toEqual([
      ['backend-developer', 'backend-developer'],
      ['strict-reviewer', 'strict-reviewer']
    ])
  })

  it('gives each agent the instructions of its own preset', async () => {
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'strict-reviewer': { role: 'reviewer' }
      },
      buildOptions: { modelNameByTier: MODEL_NAME_BY_TIER }
    })

    const agentByName = createAgentsFromPresets({ agentPresetByName })

    expect(await agentByName['strict-reviewer']?.getInstructions()).toBe(
      agentPresetByName['strict-reviewer']?.instructions
    )
  })

  it('asks the model resolver for the model of each preset', () => {
    const requestedModelNames: string[] = []
    const agentPresetByName = buildAgentPresetsFromConfig({
      agentPresets: {
        'backend-developer': { role: 'developer' },
        'strict-reviewer': { role: 'reviewer' }
      },
      buildOptions: { modelNameByTier: MODEL_NAME_BY_TIER }
    })

    createAgentsFromPresets({
      agentPresetByName,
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
        'strict-reviewer': { role: 'reviewer' }
      },
      buildOptions: { modelNameByTier: { balanced: 'test-provider/balanced-model' } }
    })

    const createAgents = (): unknown => createAgentsFromPresets({ agentPresetByName })

    expect(createAgents).toThrowError(AgentAdapterError)
    expect(createAgents).toThrowError(
      expect.objectContaining({
        code: 'MODEL_NAME_MISSING',
        details: { agentPresetName: 'strict-reviewer' }
      })
    )
  })

  it('creates no agent when there is no preset', () => {
    expect(createAgentsFromPresets({ agentPresetByName: {} })).toEqual({})
  })
})

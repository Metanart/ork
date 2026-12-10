import { Agent } from '@mastra/core/agent'

import type { TAgentModelResolver, TCreateAgentFromPresetOptions } from './agent-adapter.types.js'
import { AgentAdapterError } from './agent-adapter-error.js'

const resolveModelByName: TAgentModelResolver = (modelName) => modelName

export function createAgentFromPreset({
  agentPresetName,
  agentPreset,
  resolveModel = resolveModelByName
}: TCreateAgentFromPresetOptions): Agent {
  const { instructions, model } = agentPreset
  const modelName = model.name
  if (modelName === null) {
    throw new AgentAdapterError(
      'MODEL_NAME_MISSING',
      `The agent preset "${agentPresetName}" names no model: give the model name of the tier "${model.tier}" in the config of the builder`,
      { agentPresetName }
    )
  }
  return new Agent({
    id: agentPresetName,
    name: agentPresetName,
    instructions,
    model: resolveModel(modelName)
  })
}

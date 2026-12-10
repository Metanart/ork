import type { TAgentByName, TCreateAgentsFromPresetsOptions } from './agent-adapter.types.js'
import { createAgentFromPreset } from './create-agent-from-preset.js'

export function createAgentsFromPresets({
  agentPresetByName,
  documentKindPresetByKind,
  resolveModel
}: TCreateAgentsFromPresetsOptions): TAgentByName {
  return Object.fromEntries(
    Object.entries(agentPresetByName).map(([agentPresetName, agentPreset]) => [
      agentPresetName,
      createAgentFromPreset({
        agentPresetName,
        agentPreset,
        documentKindPresetByKind,
        ...(resolveModel === undefined ? {} : { resolveModel })
      })
    ])
  )
}

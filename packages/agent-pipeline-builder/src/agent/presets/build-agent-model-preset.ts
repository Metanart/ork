import type { TAgentModelPreset, TAgentModelPresetDefinition } from './agent-presets.types.js'

export function buildAgentModelPreset<GModelName extends string = string>(
  modelDefinition: TAgentModelPresetDefinition<GModelName>
): TAgentModelPreset<GModelName> {
  return {
    name: modelDefinition.name ?? null,
    fallbackNames: modelDefinition.fallbackNames ?? [],
    effort: modelDefinition.effort ?? null,
    temperature: modelDefinition.temperature ?? null
  }
}

import type { TAgentModelNameByTier, TAgentModelTier } from '../models/agent-models.types.js'

import type { TAgentModelPreset, TAgentModelPresetDefinition } from './agent-presets.types.js'

function resolveModelNameByTier<GModelName extends string>(
  tier: TAgentModelTier | null,
  modelNameByTier: TAgentModelNameByTier<GModelName>
): GModelName | null {
  if (tier === null) {
    return null
  }

  return modelNameByTier[tier] ?? null
}

export function buildAgentModelPreset<GModelName extends string = string>(
  modelDefinition: TAgentModelPresetDefinition<GModelName>,
  modelNameByTier: TAgentModelNameByTier<GModelName>
): TAgentModelPreset<GModelName> {
  const tier = modelDefinition.tier ?? null

  return {
    name: modelDefinition.name ?? resolveModelNameByTier(tier, modelNameByTier),
    tier,
    fallbackNames: modelDefinition.fallbackNames ?? [],
    effort: modelDefinition.effort ?? null,
    temperature: modelDefinition.temperature ?? null
  }
}

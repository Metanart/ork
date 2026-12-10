import type { TAgentPresetDefinition } from './agent-presets.types.js'

export function mergeAgentPresetDefinitions<
  GRoleModelName extends string,
  GAuthorModelName extends string
>(
  roleDefinition: TAgentPresetDefinition<GRoleModelName>,
  authorDefinition: TAgentPresetDefinition<GAuthorModelName>
): TAgentPresetDefinition<GRoleModelName | GAuthorModelName> {
  return {
    ...roleDefinition,
    ...authorDefinition,
    model: { ...roleDefinition.model, ...authorDefinition.model }
  }
}

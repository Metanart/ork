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
    model: { ...roleDefinition.model, ...authorDefinition.model },
    session: {
      ...roleDefinition.session,
      ...authorDefinition.session,
      limits: { ...roleDefinition.session?.limits, ...authorDefinition.session?.limits },
      limitStopEffects: {
        ...roleDefinition.session?.limitStopEffects,
        ...authorDefinition.session?.limitStopEffects
      }
    },
    step: {
      limits: { ...roleDefinition.step?.limits, ...authorDefinition.step?.limits },
      limitStopEffects: {
        ...roleDefinition.step?.limitStopEffects,
        ...authorDefinition.step?.limitStopEffects
      }
    },
    toolCall: {
      limits: { ...roleDefinition.toolCall?.limits, ...authorDefinition.toolCall?.limits },
      limitStopEffects: {
        ...roleDefinition.toolCall?.limitStopEffects,
        ...authorDefinition.toolCall?.limitStopEffects
      }
    }
  }
}

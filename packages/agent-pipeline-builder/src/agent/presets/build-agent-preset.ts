import { DEFAULT_AGENT_PRESET_DEFINITION_BY_ROLE } from './roles/agent-preset-definition-by-role.js'
import type { TDefaultAgentRoleModelName } from './roles/agent-preset-definition-by-role.types.js'
import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition
} from './agent-presets.types.js'
import { buildAgentInstructions } from './build-agent-instructions.js'
import { buildAgentModelPreset } from './build-agent-model-preset.js'
import { buildAgentSessionPreset } from './build-agent-session-preset.js'
import { buildAgentStepPreset } from './build-agent-step-preset.js'
import { buildAgentToolCallPreset } from './build-agent-tool-call-preset.js'
import { mergeAgentPresetDefinitions } from './merge-agent-preset-definitions.js'

export function buildAgentPreset<GModelName extends string = string>(
  authorDefinition: TAgentPresetDefinition<GModelName>,
  options: TAgentPresetBuildOptions = {}
): TAgentPreset<GModelName | TDefaultAgentRoleModelName> {
  const definition = mergeAgentPresetDefinitions<TDefaultAgentRoleModelName, GModelName>(
    DEFAULT_AGENT_PRESET_DEFINITION_BY_ROLE[authorDefinition.role],
    authorDefinition
  )
  const writtenDocumentKinds = definition.writtenDocumentKinds ?? []

  const agentPresetWithoutInstructions = {
    role: definition.role,
    specialization: definition.specialization ?? null,
    model: buildAgentModelPreset(definition.model ?? {}),
    tools: definition.tools ?? [],
    writtenDocumentKinds,
    session: buildAgentSessionPreset(definition.session ?? {}, writtenDocumentKinds, options),
    step: buildAgentStepPreset(definition.step ?? {}),
    toolCall: buildAgentToolCallPreset(definition.toolCall ?? {})
  }

  return {
    ...agentPresetWithoutInstructions,
    instructions: buildAgentInstructions(agentPresetWithoutInstructions, options)
  }
}

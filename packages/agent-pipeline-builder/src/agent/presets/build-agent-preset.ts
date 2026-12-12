import { buildAgentWorkFolderInstructions } from '../capabilities/build-agent-work-folder-instructions.js'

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
import { buildAgentToolPresets } from './build-agent-tool-presets.js'
import { mergeAgentPresetDefinitions } from './merge-agent-preset-definitions.js'

export function buildAgentPreset<GModelName extends string = string>(
  authorDefinition: TAgentPresetDefinition<GModelName>,
  options: TAgentPresetBuildOptions<GModelName> = {}
): TAgentPreset<GModelName | TDefaultAgentRoleModelName> {
  const definition = mergeAgentPresetDefinitions<TDefaultAgentRoleModelName, GModelName>(
    DEFAULT_AGENT_PRESET_DEFINITION_BY_ROLE[authorDefinition.role],
    authorDefinition
  )
  const writtenDocumentKinds = definition.writtenDocumentKinds ?? []
  const capabilities = definition.capabilities ?? []
  const stepPreset = buildAgentStepPreset(definition.step ?? {})

  const agentPresetWithoutInstructions = {
    role: definition.role,
    specialization: definition.specialization ?? null,
    model: buildAgentModelPreset<GModelName | TDefaultAgentRoleModelName>(
      definition.model ?? {},
      options.modelNameByTier ?? {}
    ),
    tools: buildAgentToolPresets(
      { role: definition.role, tools: definition.tools ?? [], writtenDocumentKinds },
      options
    ),
    capabilities,
    writtenDocumentKinds,
    session: buildAgentSessionPreset(
      {
        sessionDefinition: definition.session ?? {},
        stepLimitSettings: stepPreset.limits,
        writtenDocumentKinds
      },
      options
    ),
    step: stepPreset,
    toolCall: buildAgentToolCallPreset(definition.toolCall ?? {}),
    workFolderInstructions: buildAgentWorkFolderInstructions(capabilities, options)
  }

  return {
    ...agentPresetWithoutInstructions,
    instructions: buildAgentInstructions(agentPresetWithoutInstructions, options)
  }
}

import { DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE } from '../documents/agent-written-document-kinds-by-role.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'
import { DEFAULT_AGENT_TOOLS_BY_ROLE } from '../tools/agent-tools-by-role.js'

import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition
} from './agent-presets.types.js'

const INSTRUCTIONS_SEPARATOR = '\n\n'

export function buildAgentPreset(
  definition: TAgentPresetDefinition,
  options: TAgentPresetBuildOptions = {}
): TAgentPreset {
  const { role, specialization } = definition
  const tools = definition.tools ?? DEFAULT_AGENT_TOOLS_BY_ROLE[role]
  const writtenDocumentKinds =
    definition.writtenDocumentKinds ?? DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE[role]
  const roleInstructions = options.roleInstructions?.[role] ?? DEFAULT_AGENT_ROLE_INSTRUCTIONS[role]

  if (specialization === undefined) {
    return {
      role,
      specialization: null,
      tools,
      writtenDocumentKinds,
      instructions: roleInstructions
    }
  }

  const specializationInstructions =
    options.specializationInstructions?.[specialization] ??
    DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS[specialization]

  return {
    role,
    specialization,
    tools,
    writtenDocumentKinds,
    instructions: [roleInstructions, specializationInstructions].join(INSTRUCTIONS_SEPARATOR)
  }
}

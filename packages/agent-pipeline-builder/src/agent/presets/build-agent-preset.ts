import { DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE } from '../documents/agent-written-document-kinds-by-role.js'
import { DEFAULT_AGENT_TOOLS_BY_ROLE } from '../tools/agent-tools-by-role.js'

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

export function buildAgentPreset<GModelName extends string = string>(
  definition: TAgentPresetDefinition<GModelName>,
  options: TAgentPresetBuildOptions = {}
): TAgentPreset<GModelName> {
  const { role } = definition
  const writtenDocumentKinds =
    definition.writtenDocumentKinds ?? DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE[role]

  const agentPresetWithoutInstructions = {
    role,
    specialization: definition.specialization ?? null,
    model: buildAgentModelPreset(definition.model ?? {}),
    tools: definition.tools ?? DEFAULT_AGENT_TOOLS_BY_ROLE[role],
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

import { DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS } from '../../document/kinds/document-kind-unfinished-instructions.js'
import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type { TLimitSetting } from '../../shared/limits/limits.types.js'
import { DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE } from '../documents/agent-written-document-kinds-by-role.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SESSION_LIMIT_MAXIMUMS } from '../scopes/session/limits/agent-session-limit-maximums.js'
import { AGENT_SESSION_LIMIT_UNIT_BY_LIMIT } from '../scopes/session/limits/agent-session-limit-unit-by-limit.js'
import type {
  TAgentSessionLimit,
  TAgentSessionLimitMaximums,
  TAgentSessionLimitSettings
} from '../scopes/session/limits/agent-session-limits.types.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'
import type { TAgentSpecialization } from '../specializations/agent-specializations.types.js'
import { DEFAULT_AGENT_TOOLS_BY_ROLE } from '../tools/agent-tools-by-role.js'

import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition
} from './agent-presets.types.js'

const INSTRUCTIONS_SEPARATOR = '\n\n'

function resolveSpecializationInstructions(
  specialization: TAgentSpecialization | undefined,
  options: TAgentPresetBuildOptions
): string | null {
  if (specialization === undefined) {
    return null
  }

  return (
    options.specializationInstructions?.[specialization] ??
    DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS[specialization]
  )
}

function resolveDocumentKindUnfinishedInstructions(
  documentKind: TWrittenDocumentKind,
  options: TAgentPresetBuildOptions
): string | null {
  const customInstructions = options.documentKindUnfinishedInstructions?.[documentKind]

  if (customInstructions !== undefined) {
    return customInstructions
  }

  return DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS[documentKind]
}

function buildAgentSessionLimitSettings(
  customMaximums: Partial<TAgentSessionLimitMaximums>
): TAgentSessionLimitSettings {
  const buildLimitSetting = (limit: TAgentSessionLimit): TLimitSetting | null => {
    const customMaximum = customMaximums[limit]
    const maximum =
      customMaximum === undefined ? DEFAULT_AGENT_SESSION_LIMIT_MAXIMUMS[limit] : customMaximum

    if (maximum === null) {
      return null
    }

    return { maximum, unit: AGENT_SESSION_LIMIT_UNIT_BY_LIMIT[limit] }
  }

  return {
    duration: buildLimitSetting('duration'),
    'token-count': buildLimitSetting('token-count'),
    cost: buildLimitSetting('cost'),
    'agent-step-count': buildLimitSetting('agent-step-count'),
    'tool-call-count': buildLimitSetting('tool-call-count'),
    'repeated-agent-step-count': buildLimitSetting('repeated-agent-step-count'),
    'subagent-depth': buildLimitSetting('subagent-depth')
  }
}

export function buildAgentPreset(
  definition: TAgentPresetDefinition,
  options: TAgentPresetBuildOptions = {}
): TAgentPreset {
  const { role, specialization } = definition
  const tools = definition.tools ?? DEFAULT_AGENT_TOOLS_BY_ROLE[role]
  const writtenDocumentKinds =
    definition.writtenDocumentKinds ?? DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE[role]

  const instructionParts = [
    options.roleInstructions?.[role] ?? DEFAULT_AGENT_ROLE_INSTRUCTIONS[role],
    resolveSpecializationInstructions(specialization, options),
    ...writtenDocumentKinds.map((documentKind) =>
      resolveDocumentKindUnfinishedInstructions(documentKind, options)
    )
  ]

  return {
    role,
    specialization: specialization ?? null,
    tools,
    writtenDocumentKinds,
    session: {
      limits: buildAgentSessionLimitSettings(definition.session?.limits ?? {})
    },
    instructions: instructionParts
      .filter((instructionPart) => instructionPart !== null)
      .join(INSTRUCTIONS_SEPARATOR)
  }
}

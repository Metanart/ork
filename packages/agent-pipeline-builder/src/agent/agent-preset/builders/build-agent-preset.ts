import { AGENT_DOCUMENT_KINDS_BY_ROLE } from '../../agent-document/relations/agent-document-kind-by-role.js'
import { AGENT_LIMIT_UNIT_BY_LIMIT } from '../../agent-limit/relations/agent-limit-unit-by-limit.js'
import { AGENT_ROLE_DESCRIPTIONS } from '../../agent-role/dictionaries/agent-role-description.js'
import { AGENT_SPECIALIZATION_DESCRIPTIONS } from '../../agent-specialization/dictionaries/agent-specialization-description.js'
import type { TAgentPreset, TAgentPresetDefinition } from '../types/agent-preset.types.js'

export function buildAgentPreset(definition: TAgentPresetDefinition): TAgentPreset {
  const documentKinds = AGENT_DOCUMENT_KINDS_BY_ROLE[definition.role]

  return {
    name: definition.name,
    role: definition.role,
    roleDescription: AGENT_ROLE_DESCRIPTIONS[definition.role],
    specializations: definition.specializations.map((specialization) => ({
      specialization,
      description: AGENT_SPECIALIZATION_DESCRIPTIONS[specialization]
    })),
    model: definition.model,
    settings: definition.settings ?? {},
    limitRules: (definition.limitRules ?? []).map((limitRule) => ({
      scope: limitRule.scope,
      limit: limitRule.limit,
      value: limitRule.value,
      unit: AGENT_LIMIT_UNIT_BY_LIMIT[limitRule.limit],
      effect: limitRule.effect,
      mode: limitRule.mode
    })),
    documentKinds: {
      reads: [...documentKinds.reads],
      writes: [...documentKinds.writes]
    }
  }
}

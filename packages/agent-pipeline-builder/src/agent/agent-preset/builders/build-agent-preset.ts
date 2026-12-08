import { AGENT_DOCUMENT_KINDS_BY_ROLE } from '../../agent-document/relations/agent-document-kind-by-role.js'
import { AGENT_ROLE_DESCRIPTIONS } from '../../agent-role/dictionaries/agent-role-description.js'
import { AGENT_SPECIALIZATION_DESCRIPTIONS } from '../../agent-specialization/dictionaries/agent-specialization-description.js'
import { AgentPresetDefinitionError } from '../errors/agent-preset-definition-error.js'
import type { TAgentPreset, TAgentPresetDefinition } from '../types/agent-preset.types.js'
import { listAgentPresetLimitRuleViolations } from '../violations/list-agent-preset-limit-rule-violations.js'

import { buildAgentPresetLimitRule } from './build-agent-preset-limit-rule.js'

export function buildAgentPreset(definition: TAgentPresetDefinition): TAgentPreset {
  const limitRules = definition.limitRules ?? []
  const violations = limitRules.flatMap((limitRule, index) =>
    listAgentPresetLimitRuleViolations(limitRule, ['limitRules', index])
  )
  if (violations.length > 0) {
    throw new AgentPresetDefinitionError(definition.name, violations)
  }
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
    limitRules: limitRules.map((limitRule) => buildAgentPresetLimitRule(limitRule)),
    documentKinds: {
      reads: [...documentKinds.reads],
      writes: [...documentKinds.writes]
    }
  }
}

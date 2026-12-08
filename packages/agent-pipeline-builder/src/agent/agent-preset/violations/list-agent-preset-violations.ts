import { filterByFunnel } from '../../../funnel/filter-by-funnel.js'
import { AGENT_SPECIALIZATIONS_BY_ROLE } from '../../agent-specialization/relations/agent-specialization-by-role.js'
import type { TAgentPresetDefinition } from '../types/agent-preset.types.js'
import type { TAgentPresetChoice } from '../types/agent-preset-choice.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

import { listAgentPresetChoiceViolations } from './list-agent-preset-choice-violations.js'
import { listAgentPresetLimitRuleViolations } from './list-agent-preset-limit-rule-violations.js'

export function listAgentPresetViolations(
  definition: TAgentPresetDefinition
): readonly TAgentPresetViolation[] {
  const allowedSpecializations = filterByFunnel([AGENT_SPECIALIZATIONS_BY_ROLE[definition.role]])
  const choices: readonly TAgentPresetChoice[] = definition.specializations.map(
    (specialization, index) => ({
      path: ['specializations', index],
      value: specialization,
      allowedValues: allowedSpecializations
    })
  )

  return [
    ...listAgentPresetChoiceViolations(choices),
    ...(definition.limitRules ?? []).flatMap((limitRule, index) =>
      listAgentPresetLimitRuleViolations(limitRule, ['limitRules', index])
    )
  ]
}

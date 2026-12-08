import { filterByFunnel } from '../../../funnel/filter-by-funnel.js'
import { AGENT_HANDLERS_BY_SCOPE } from '../../agent-handler/relations/agent-handler-by-scope.js'
import { AGENT_HANDLERS_BY_TRIGGER } from '../../agent-handler/relations/agent-handler-by-trigger.js'
import type { TAgentPresetChoice } from '../types/agent-preset-choice.types.js'
import type { TAgentPresetFailureRuleDefinition } from '../types/agent-preset-failure-rule.types.js'
import type { TAgentPresetScope } from '../types/agent-preset-scope.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

import { listAgentPresetChoiceViolations } from './list-agent-preset-choice-violations.js'
import { listAgentPresetHandlerViolations } from './list-agent-preset-handler-violations.js'
import { listAgentPresetOrderedHandlerChoices } from './list-agent-preset-ordered-handler-choices.js'

export function listAgentPresetFailureRuleViolations(
  definition: TAgentPresetFailureRuleDefinition,
  path: TAgentPresetViolation['path'],
  allowedScopes: readonly TAgentPresetScope[]
): readonly TAgentPresetViolation[] {
  const allowedHandlers = filterByFunnel([
    AGENT_HANDLERS_BY_SCOPE[definition.scope],
    AGENT_HANDLERS_BY_TRIGGER['after-failure']
  ])
  const choices: readonly TAgentPresetChoice[] = [
    { path: [...path, 'scope'], value: definition.scope, allowedValues: allowedScopes },
    ...listAgentPresetOrderedHandlerChoices(
      definition.afterFailureHandlers,
      [...path, 'afterFailureHandlers'],
      allowedHandlers
    )
  ]

  return [
    ...listAgentPresetChoiceViolations(choices),
    ...definition.afterFailureHandlers.flatMap((entry, index) =>
      listAgentPresetHandlerViolations(entry, [...path, 'afterFailureHandlers', index])
    )
  ]
}

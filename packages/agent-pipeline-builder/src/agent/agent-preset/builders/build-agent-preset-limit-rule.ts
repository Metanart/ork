import { AGENT_HANDLERS_BY_PHASE } from '../../agent-handler/relations/agent-handler-by-phase.js'
import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'
import { AGENT_LIMIT_UNIT_BY_LIMIT } from '../../agent-limit/relations/agent-limit-unit-by-limit.js'
import { AGENT_SCOPE_PHASES } from '../../agent-scope/const/agent-scope.js'
import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type {
  TAgentPresetLimitRule,
  TAgentPresetLimitRuleDefinition
} from '../types/agent-preset-limit-rule.types.js'

function listAgentHandlerPhases(handler: TAgentHandler): readonly TAgentScopePhase[] {
  const handlersByPhase: Readonly<Record<TAgentScopePhase, readonly TAgentHandler[]>> =
    AGENT_HANDLERS_BY_PHASE

  return AGENT_SCOPE_PHASES.filter((phase) => handlersByPhase[phase].includes(handler))
}

import { buildAgentPresetOrderedHandlers } from './build-agent-preset-ordered-handlers.js'

export function buildAgentPresetLimitRule(
  definition: TAgentPresetLimitRuleDefinition
): TAgentPresetLimitRule {
  const unit = AGENT_LIMIT_UNIT_BY_LIMIT[definition.limit]

  return {
    scope: definition.scope,
    limit: definition.limit,
    value: definition.value,
    unit,
    effect: definition.effect,
    mode: definition.mode,
    thresholdHandlers: (definition.thresholdHandlers ?? []).flatMap((thresholdHandler) =>
      listAgentHandlerPhases(thresholdHandler.handler).map((phase) => ({
        ...thresholdHandler,
        phase,
        thresholdValue: Math.floor((definition.value * thresholdHandler.thresholdPercent) / 100)
      }))
    ),
    intervalHandlers: (definition.intervalHandlers ?? []).flatMap((intervalHandler) =>
      listAgentHandlerPhases(intervalHandler.handler).map((phase) => ({
        ...intervalHandler,
        phase,
        intervalUnit: unit
      }))
    ),
    stopHandlers: (definition.stopHandlers ?? []).flatMap((stopHandler) =>
      listAgentHandlerPhases(stopHandler.handler).map((phase) => ({
        ...stopHandler,
        phase
      }))
    ),
    afterStopHandlers: buildAgentPresetOrderedHandlers(definition.afterStopHandlers ?? [])
  }
}

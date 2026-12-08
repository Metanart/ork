import { AGENT_HANDLERS_BY_PHASE } from '../../agent-handler/relations/agent-handler-by-phase.js'
import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'
import { AGENT_LIMIT_UNIT_BY_LIMIT } from '../../agent-limit/relations/agent-limit-unit-by-limit.js'
import { AGENT_SCOPE_PHASES } from '../../agent-scope/const/agent-scope.js'
import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type {
  TAgentPresetLimitRule,
  TAgentPresetLimitRuleDefinition
} from '../types/agent-preset-limit-rule.types.js'

export function buildAgentPresetLimitRule(
  definition: TAgentPresetLimitRuleDefinition
): TAgentPresetLimitRule {
  const handlersByPhase: Readonly<Record<TAgentScopePhase, readonly TAgentHandler[]>> =
    AGENT_HANDLERS_BY_PHASE
  const stopHandlers: readonly { readonly handler: TAgentHandler }[] = definition.stopHandlers ?? []
  const afterStopHandlers: readonly { readonly handler: TAgentHandler }[] =
    definition.afterStopHandlers ?? []

  return {
    scope: definition.scope,
    limit: definition.limit,
    value: definition.value,
    unit: AGENT_LIMIT_UNIT_BY_LIMIT[definition.limit],
    effect: definition.effect,
    mode: definition.mode,
    stopHandlers: stopHandlers.flatMap((stopHandler) =>
      AGENT_SCOPE_PHASES.filter((phase) =>
        handlersByPhase[phase].includes(stopHandler.handler)
      ).map((phase) => ({ handler: stopHandler.handler, phase }))
    ),
    afterStopHandlers: afterStopHandlers.map((afterStopHandler) => ({
      handler: afterStopHandler.handler
    }))
  }
}

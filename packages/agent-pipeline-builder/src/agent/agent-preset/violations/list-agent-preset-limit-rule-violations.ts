import { filterByFunnel } from '../../../funnel/filter-by-funnel.js'
import { AGENT_HANDLERS_BY_MODE } from '../../agent-handler/relations/agent-handler-by-mode.js'
import { AGENT_HANDLERS_BY_SCOPE } from '../../agent-handler/relations/agent-handler-by-scope.js'
import { AGENT_HANDLERS_BY_TRIGGER } from '../../agent-handler/relations/agent-handler-by-trigger.js'
import { AGENT_LIMITS_BY_SCOPE } from '../../agent-limit/relations/agent-limit-by-scope.js'
import { AGENT_STOP_EFFECTS_BY_LIMIT } from '../../agent-stop/relations/agent-stop-effect-by-limit.js'
import { AGENT_STOP_EFFECTS_BY_SCOPE } from '../../agent-stop/relations/agent-stop-effect-by-scope.js'
import { AGENT_STOP_EFFECT_EXCEPTIONS } from '../../agent-stop/relations/agent-stop-effect-exception.js'
import { AGENT_STOP_MODES_BY_EFFECT } from '../../agent-stop/relations/agent-stop-mode-by-effect.js'
import { AGENT_STOP_MODES_BY_SCOPE } from '../../agent-stop/relations/agent-stop-mode-by-scope.js'
import type { TAgentPresetChoice } from '../types/agent-preset-choice.types.js'
import type { TAgentPresetLimitRuleDefinition } from '../types/agent-preset-limit-rule.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

import { listAgentPresetChoiceViolations } from './list-agent-preset-choice-violations.js'

export function listAgentPresetLimitRuleViolations(
  definition: TAgentPresetLimitRuleDefinition,
  path: TAgentPresetViolation['path']
): readonly TAgentPresetViolation[] {
  const { scope, limit, effect, mode } = definition
  const handlerLists = [
    {
      name: 'thresholdHandlers',
      allowedHandlers: filterByFunnel([
        AGENT_HANDLERS_BY_SCOPE[scope],
        AGENT_HANDLERS_BY_TRIGGER.threshold
      ])
    },
    {
      name: 'intervalHandlers',
      allowedHandlers: filterByFunnel([
        AGENT_HANDLERS_BY_SCOPE[scope],
        AGENT_HANDLERS_BY_TRIGGER.interval
      ])
    },
    {
      name: 'stopHandlers',
      allowedHandlers: filterByFunnel([
        AGENT_HANDLERS_BY_SCOPE[scope],
        AGENT_HANDLERS_BY_TRIGGER.stop
      ])
    },
    {
      name: 'afterStopHandlers',
      allowedHandlers: filterByFunnel([
        AGENT_HANDLERS_BY_SCOPE[scope],
        AGENT_HANDLERS_BY_MODE[mode]
      ])
    }
  ] as const
  const choices: readonly TAgentPresetChoice[] = [
    {
      path: [...path, 'limit'],
      value: limit,
      allowedValues: filterByFunnel([AGENT_LIMITS_BY_SCOPE[scope]])
    },
    {
      path: [...path, 'effect'],
      value: effect,
      allowedValues: filterByFunnel([
        AGENT_STOP_EFFECTS_BY_SCOPE[scope],
        AGENT_STOP_EFFECTS_BY_LIMIT[limit]
      ]).filter(
        (allowedEffect) =>
          !AGENT_STOP_EFFECT_EXCEPTIONS.some(
            (exception) =>
              exception.scope === scope &&
              exception.limit === limit &&
              exception.effect === allowedEffect
          )
      )
    },
    {
      path: [...path, 'mode'],
      value: mode,
      allowedValues: filterByFunnel([
        AGENT_STOP_MODES_BY_SCOPE[scope],
        AGENT_STOP_MODES_BY_EFFECT[effect]
      ])
    },
    ...handlerLists.flatMap((handlerList) =>
      (definition[handlerList.name] ?? []).map((entry, index) => ({
        path: [...path, handlerList.name, index, 'handler'],
        value: entry.handler,
        allowedValues: handlerList.allowedHandlers
      }))
    )
  ]

  return listAgentPresetChoiceViolations(choices)
}

import { filterByFunnel } from '../../../funnel/filter-by-funnel.js'
import { AGENT_HANDLER_PARAMETERS } from '../../agent-handler/const/agent-handler-parameter.js'
import { AGENT_HANDLER_PARAMETERS_BY_HANDLER } from '../../agent-handler/relations/agent-handler-parameter-by-handler.js'
import type { TAgentHandlerParameter } from '../../agent-handler/types/agent-handler-parameter.types.js'
import type { TAgentPresetHandler } from '../types/agent-preset-handler.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

import { listAgentPresetChoiceViolations } from './list-agent-preset-choice-violations.js'
import { listAgentPresetQuantityViolations } from './list-agent-preset-quantity-violations.js'

export function listAgentPresetHandlerViolations(
  definition: TAgentPresetHandler,
  path: TAgentPresetViolation['path']
): readonly TAgentPresetViolation[] {
  const allowedParameters: readonly TAgentHandlerParameter[] = filterByFunnel([
    AGENT_HANDLER_PARAMETERS_BY_HANDLER[definition.handler]
  ])
  const givenParameters = AGENT_HANDLER_PARAMETERS.flatMap((parameter) => {
    const value = definition[parameter]

    return value === undefined ? [] : [{ parameter, value }]
  })

  return [
    ...listAgentPresetChoiceViolations(
      givenParameters.map(({ parameter }) => ({
        path,
        value: parameter,
        allowedValues: allowedParameters
      }))
    ),
    ...allowedParameters
      .filter((parameter) => definition[parameter] === undefined)
      .map((parameter) => ({ code: 'value-missing' as const, path: [...path, parameter] })),
    ...listAgentPresetQuantityViolations(
      givenParameters.map(({ parameter, value }) => ({
        path: [...path, parameter],
        value,
        minimum: 1,
        maximum: Number.MAX_SAFE_INTEGER
      }))
    )
  ]
}

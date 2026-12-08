import { canAgentHandlerFollow } from '../../agent-handler/run-conditions/can-agent-handler-follow.js'
import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'
import type { TAgentPresetChoice } from '../types/agent-preset-choice.types.js'
import type { TAgentPresetHandler } from '../types/agent-preset-handler.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

export function listAgentPresetOrderedHandlerChoices(
  definitions: readonly TAgentPresetHandler[],
  path: TAgentPresetViolation['path'],
  allowedHandlers: readonly TAgentHandler[]
): readonly TAgentPresetChoice[] {
  return definitions.map((definition, index) => {
    const earlierHandlers = definitions
      .slice(0, index)
      .map((earlierDefinition) => earlierDefinition.handler)

    return {
      path: [...path, index, 'handler'],
      value: definition.handler,
      allowedValues: allowedHandlers.filter((allowedHandler) =>
        canAgentHandlerFollow(allowedHandler, earlierHandlers)
      )
    }
  })
}

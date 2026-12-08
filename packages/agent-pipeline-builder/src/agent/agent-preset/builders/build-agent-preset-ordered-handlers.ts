import { findAgentHandlerRunCondition } from '../../agent-handler/run-conditions/find-agent-handler-run-condition.js'
import type {
  TAgentPresetHandler,
  TAgentPresetOrderedHandler
} from '../types/agent-preset-handler.types.js'

export function buildAgentPresetOrderedHandlers(
  definitions: readonly TAgentPresetHandler[]
): readonly TAgentPresetOrderedHandler[] {
  return definitions.map((definition, index) => ({
    ...definition,
    runCondition: findAgentHandlerRunCondition(
      definition.handler,
      definitions.slice(0, index).map((earlierDefinition) => earlierDefinition.handler)
    )
  }))
}

import { AGENT_HANDLERS_BY_RUN_CONDITION } from '../relations/agent-handler-by-run-condition.js'
import type { TAgentHandler, TAgentHandlerRunCondition } from '../types/agent-handler.types.js'

import { findAgentHandlerRunCondition } from './find-agent-handler-run-condition.js'

export function canAgentHandlerFollow(
  handler: TAgentHandler,
  earlierHandlers: readonly TAgentHandler[]
): boolean {
  const handlersByRunCondition: Readonly<
    Record<TAgentHandlerRunCondition, readonly TAgentHandler[]>
  > = AGENT_HANDLERS_BY_RUN_CONDITION

  return handlersByRunCondition[findAgentHandlerRunCondition(handler, earlierHandlers)].includes(
    handler
  )
}

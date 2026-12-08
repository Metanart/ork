import { AGENT_HANDLERS_BY_RUN_CONDITION } from '../relations/agent-handler-by-run-condition.js'
import type { TAgentHandler, TAgentHandlerRunCondition } from '../types/agent-handler.types.js'

export function findAgentHandlerRunCondition(
  handler: TAgentHandler,
  earlierHandlers: readonly TAgentHandler[]
): TAgentHandlerRunCondition {
  const retryHandlers: readonly TAgentHandler[] = AGENT_HANDLERS_BY_RUN_CONDITION['retries-remain']

  if (earlierHandlers.some((earlierHandler) => retryHandlers.includes(earlierHandler))) {
    return 'retries-exhausted'
  }

  return retryHandlers.includes(handler) ? 'retries-remain' : 'always'
}

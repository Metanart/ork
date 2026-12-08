import type { TAgentHandlerTrigger } from '../types/agent-handler.types.js'

import type { AGENT_HANDLERS_BY_TRIGGER } from './agent-handler-by-trigger.js'

export type TAgentHandlerByTrigger = {
  readonly [GTrigger in TAgentHandlerTrigger]: (typeof AGENT_HANDLERS_BY_TRIGGER)[GTrigger][number]
}

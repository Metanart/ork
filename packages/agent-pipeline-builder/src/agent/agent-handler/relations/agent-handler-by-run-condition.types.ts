import type { TAgentHandlerRunCondition } from '../types/agent-handler.types.js'

import type { AGENT_HANDLERS_BY_RUN_CONDITION } from './agent-handler-by-run-condition.js'

export type TAgentHandlerByRunCondition = {
  readonly [
    GRunCondition in TAgentHandlerRunCondition
  ]: (typeof AGENT_HANDLERS_BY_RUN_CONDITION)[GRunCondition][number]
}

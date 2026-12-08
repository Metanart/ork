import type { TAgentOngoingHandler } from '../base/agent-ongoing-handler.types.js'
import type { TAgentScope } from '../base/agent-scope.types.js'
import type { TAgentLimitByScope } from '../relations/agent-limit-by-scope.types.js'

export type TAgentOngoingRule<GScope extends TAgentScope> = {
  readonly handler: TAgentOngoingHandler
  readonly every: {
    readonly limit: TAgentLimitByScope[GScope]
    readonly amount: number
  }
}

import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentLimitByScope } from '../relations/agent-limit-by-scope.types.js'

import type { TAgentStopRule } from './agent-stop-rule.types.js'

export type TAgentLimitRule<GScope extends TAgentScope> = TAgentStopRule<GScope> & {
  readonly limit: TAgentLimitByScope[GScope]
  readonly maximum: number
  readonly warningThreshold?: number
}

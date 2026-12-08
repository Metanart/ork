import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'

import type { AGENT_LIMITS_BY_SCOPE } from './agent-limit-by-scope.js'

export type TAgentLimitByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_LIMITS_BY_SCOPE)[GScope][number]
}

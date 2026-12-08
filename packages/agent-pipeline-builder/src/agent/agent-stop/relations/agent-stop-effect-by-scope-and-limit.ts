import type { TAgentLimitByScope } from '../../agent-limit/relations/agent-limit-by-scope.types.js'
import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'

import type { TAgentStopEffectByScope } from './agent-stop-effect-by-scope.types.js'

export const AGENT_STOP_EFFECTS_BY_SCOPE_AND_LIMIT = {
  session: {
    duration: ['interrupt-current', 'end-after-current'],
    'token-count': ['interrupt-current', 'end-after-current'],
    'input-token-count': ['end-after-current'],
    'output-token-count': ['interrupt-current', 'end-after-current'],
    cost: ['interrupt-current', 'end-after-current'],
    'nested-scope-count': ['end-after-current'],
    'repeated-scope-count': ['end-after-current']
  },
  step: {
    duration: ['interrupt-current', 'end-after-current', 'truncate-current'],
    'token-count': ['interrupt-current', 'truncate-current'],
    'input-token-count': ['interrupt-current'],
    'output-token-count': ['interrupt-current', 'truncate-current'],
    cost: ['interrupt-current', 'truncate-current'],
    'nested-scope-count': ['end-after-current', 'skip-next'],
    'retry-count': []
  },
  tool: {
    duration: ['interrupt-current', 'truncate-current'],
    'output-token-count': ['interrupt-current', 'truncate-current'],
    'retry-count': []
  }
} as const satisfies {
  readonly [GScope in TAgentScope]?: {
    readonly [GLimit in TAgentLimitByScope[GScope]]: readonly TAgentStopEffectByScope[GScope][]
  }
}

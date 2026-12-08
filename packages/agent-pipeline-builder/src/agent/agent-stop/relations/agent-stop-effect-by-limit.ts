import type { TAgentLimit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentStopEffect } from '../types/agent-stop-effect.types.js'

export const AGENT_STOP_EFFECTS_BY_LIMIT = {
  duration: ['interrupt-current', 'end-after-current', 'truncate-current'],
  'token-count': ['interrupt-current', 'end-after-current', 'truncate-current'],
  'input-token-count': ['interrupt-current', 'end-after-current'],
  'output-token-count': ['interrupt-current', 'end-after-current', 'truncate-current'],
  cost: ['interrupt-current', 'end-after-current', 'truncate-current'],
  'nested-scope-count': ['end-after-current', 'skip-next'],
  'repeated-scope-count': ['end-after-current'],
  'retry-count': []
} as const satisfies Readonly<Record<TAgentLimit, readonly TAgentStopEffect[]>>

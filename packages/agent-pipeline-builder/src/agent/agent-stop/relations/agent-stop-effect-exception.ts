import type { TAgentLimit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopEffect } from '../types/agent-stop-effect.types.js'

export const AGENT_STOP_EFFECT_EXCEPTIONS = [
  { scope: 'session', limit: 'input-token-count', effect: 'interrupt-current' },
  { scope: 'step', limit: 'token-count', effect: 'end-after-current' },
  { scope: 'step', limit: 'input-token-count', effect: 'end-after-current' },
  { scope: 'step', limit: 'output-token-count', effect: 'end-after-current' },
  { scope: 'step', limit: 'cost', effect: 'end-after-current' }
] as const satisfies readonly {
  readonly scope: TAgentScope
  readonly limit: TAgentLimit
  readonly effect: TAgentStopEffect
}[]

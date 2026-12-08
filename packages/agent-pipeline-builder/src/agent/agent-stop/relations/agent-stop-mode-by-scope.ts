import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopMode } from '../types/agent-stop.types.js'

export const AGENT_STOP_MODES_BY_SCOPE = {
  task: ['pause', 'stop'],
  session: ['pause', 'stop'],
  step: ['pause', 'stop'],
  tool: ['stop']
} as const satisfies Readonly<Record<TAgentScope, readonly TAgentStopMode[]>>

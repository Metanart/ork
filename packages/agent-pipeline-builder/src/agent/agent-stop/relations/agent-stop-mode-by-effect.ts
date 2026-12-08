import type { TAgentStopMode } from '../types/agent-stop.types.js'
import type { TAgentStopEffect } from '../types/agent-stop-effect.types.js'

export const AGENT_STOP_MODES_BY_EFFECT = {
  'interrupt-current': ['stop'],
  'end-after-current': ['pause', 'stop'],
  'truncate-current': ['stop'],
  'skip-next': ['stop']
} as const satisfies Readonly<Record<TAgentStopEffect, readonly TAgentStopMode[]>>

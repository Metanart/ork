import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentHandler } from '../types/agent-handler.types.js'

export const AGENT_HANDLERS_BY_MODE = {
  pause: ['resume-current', 'resume-with-instruction', 'escalate'],
  stop: [
    'reconstruct-handover',
    'check-consistency',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'start-next-from-handover',
    'retry',
    'escalate'
  ]
} as const satisfies Readonly<Record<TAgentStopMode, readonly TAgentHandler[]>>

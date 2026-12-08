import type { TAgentStopMode } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop.types.js'
import type { TAgentStopHandler } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'

export const AGENT_STOP_HANDLERS_BY_MODE = {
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
} as const satisfies Readonly<Record<TAgentStopMode, readonly TAgentStopHandler[]>>

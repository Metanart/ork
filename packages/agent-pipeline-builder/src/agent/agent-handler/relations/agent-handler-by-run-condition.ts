import type { TAgentHandler, TAgentHandlerRunCondition } from '../types/agent-handler.types.js'

export const AGENT_HANDLERS_BY_RUN_CONDITION = {
  always: [
    'reconstruct-handover',
    'check-consistency',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'resume-current',
    'resume-with-instruction',
    'start-next-from-handover',
    'escalate'
  ],
  'retries-remain': ['retry'],
  'retries-exhausted': [
    'reconstruct-handover',
    'check-consistency',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'resume-current',
    'resume-with-instruction',
    'start-next-from-handover',
    'escalate'
  ]
} as const satisfies Readonly<Record<TAgentHandlerRunCondition, readonly TAgentHandler[]>>

import type { TAgentHandler, TAgentHandlerTrigger } from '../types/agent-handler.types.js'

export const AGENT_HANDLERS_BY_TRIGGER = {
  threshold: ['warn-before-stop'],
  interval: ['update-checkpoint'],
  stop: [
    'let-running-action-finish',
    'drop-incomplete-action',
    'write-handover',
    'check-consistency',
    'record-stop',
    'keep-partial-result',
    'discard-result'
  ],
  'after-stop': [
    'reconstruct-handover',
    'check-consistency',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'resume-current',
    'resume-with-instruction',
    'start-next-from-handover',
    'retry',
    'escalate'
  ],
  'after-failure': [
    'reconstruct-handover',
    'check-consistency',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'start-next-from-handover',
    'retry',
    'escalate'
  ]
} as const satisfies Readonly<Record<TAgentHandlerTrigger, readonly TAgentHandler[]>>

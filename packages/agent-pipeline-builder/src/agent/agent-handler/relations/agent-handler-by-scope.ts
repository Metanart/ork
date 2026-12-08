import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentHandler } from '../types/agent-handler.types.js'

export const AGENT_HANDLERS_BY_SCOPE = {
  task: [
    'warn-before-stop',
    'update-checkpoint',
    'let-running-action-finish',
    'drop-incomplete-action',
    'record-stop',
    'write-handover',
    'reconstruct-handover',
    'check-consistency',
    'keep-partial-result',
    'discard-result',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'resume-current',
    'resume-with-instruction',
    'start-next-from-handover',
    'retry',
    'escalate'
  ],
  session: [
    'warn-before-stop',
    'update-checkpoint',
    'let-running-action-finish',
    'drop-incomplete-action',
    'record-stop',
    'write-handover',
    'reconstruct-handover',
    'check-consistency',
    'keep-partial-result',
    'discard-result',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'resume-current',
    'resume-with-instruction',
    'start-next-from-handover',
    'retry',
    'escalate'
  ],
  step: [
    'warn-before-stop',
    'let-running-action-finish',
    'drop-incomplete-action',
    'record-stop',
    'write-handover',
    'check-consistency',
    'keep-partial-result',
    'discard-result',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'resume-current',
    'resume-with-instruction',
    'retry',
    'escalate'
  ],
  tool: [
    'let-running-action-finish',
    'record-stop',
    'check-consistency',
    'keep-partial-result',
    'discard-result',
    'roll-back-to-checkpoint',
    'compensate-actions',
    'retry',
    'escalate'
  ]
} as const satisfies Readonly<Record<TAgentScope, readonly TAgentHandler[]>>

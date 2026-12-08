import type { TAgentHandler } from '../types/agent-handler.types.js'
import type { TAgentHandlerParameter } from '../types/agent-handler-parameter.types.js'

export const AGENT_HANDLER_PARAMETERS_BY_HANDLER = {
  'warn-before-stop': [],
  'update-checkpoint': [],
  'let-running-action-finish': ['gracePeriodMilliseconds'],
  'drop-incomplete-action': [],
  'record-stop': [],
  'write-handover': [],
  'reconstruct-handover': [],
  'check-consistency': [],
  'keep-partial-result': [],
  'discard-result': [],
  'roll-back-to-checkpoint': [],
  'compensate-actions': [],
  'resume-current': [],
  'resume-with-instruction': [],
  'start-next-from-handover': [],
  retry: ['maximumRetryCount'],
  escalate: []
} as const satisfies Readonly<Record<TAgentHandler, readonly TAgentHandlerParameter[]>>

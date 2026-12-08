import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'
import type { TAgentDocumentKind } from '../types/agent-document-kind.types.js'

export const AGENT_DOCUMENT_KINDS_BY_HANDLER = {
  'warn-before-stop': [],
  'update-checkpoint': ['handover'],
  'let-running-action-finish': [],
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
  'start-next-from-handover': ['handover'],
  retry: [],
  escalate: ['report', 'findings']
} as const satisfies Readonly<Record<TAgentHandler, readonly TAgentDocumentKind[]>>

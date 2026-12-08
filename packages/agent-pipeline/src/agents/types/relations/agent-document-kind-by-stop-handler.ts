import type { TAgentDocumentKind } from '../../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'
import type { TAgentStopHandler } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'

export const AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER = {
  'warn-before-stop': [],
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
} as const satisfies Readonly<Record<TAgentStopHandler, readonly TAgentDocumentKind[]>>

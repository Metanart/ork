import type { TAgentOngoingHandler } from '../../../../../agent-pipeline-builder/src/agent/agent-ongoing-handler.types.js'
import type { TAgentDocumentKind } from '../types/agent-document-kind.types.js'

export const AGENT_DOCUMENT_KINDS_BY_ONGOING_HANDLER = {
  'update-checkpoint': ['handover']
} as const satisfies Readonly<Record<TAgentOngoingHandler, readonly TAgentDocumentKind[]>>

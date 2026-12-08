import type { TAgentDocumentKind } from '../base/agent-document-kind.types.js'
import type { TAgentOngoingHandler } from '../base/agent-ongoing-handler.types.js'

export const AGENT_DOCUMENT_KINDS_BY_ONGOING_HANDLER = {
  'update-checkpoint': ['handover']
} as const satisfies Readonly<Record<TAgentOngoingHandler, readonly TAgentDocumentKind[]>>

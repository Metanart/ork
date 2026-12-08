import type { TAgentOngoingHandler } from '../../../../../agent-pipeline-builder/src/agent/agent-ongoing-handler.types.js'

import type { AGENT_DOCUMENT_KINDS_BY_ONGOING_HANDLER } from './agent-document-kind-by-ongoing-handler.js'

export type TAgentDocumentKindByOngoingHandler = {
  readonly [
    GHandler in TAgentOngoingHandler
  ]: (typeof AGENT_DOCUMENT_KINDS_BY_ONGOING_HANDLER)[GHandler][number]
}

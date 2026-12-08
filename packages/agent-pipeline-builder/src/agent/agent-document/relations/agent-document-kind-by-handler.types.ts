import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'

import type { AGENT_DOCUMENT_KINDS_BY_HANDLER } from './agent-document-kind-by-handler.js'

export type TAgentDocumentKindByHandler = {
  readonly [GHandler in TAgentHandler]: (typeof AGENT_DOCUMENT_KINDS_BY_HANDLER)[GHandler][number]
}

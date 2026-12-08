import type { TAgentStopHandler } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'

import type { AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER } from './agent-document-kind-by-stop-handler.js'

export type TAgentDocumentKindByStopHandler = {
  readonly [
    GHandler in TAgentStopHandler
  ]: (typeof AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER)[GHandler][number]
}

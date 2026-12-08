import type { TAgentToolName } from '../../agent-tool/types/agent-tool.types.js'

import type { AGENT_DOCUMENT_KINDS_BY_TOOL } from './agent-document-kind-by-tool.js'

export type TAgentDocumentKindByTool = {
  readonly [GToolName in TAgentToolName]: (typeof AGENT_DOCUMENT_KINDS_BY_TOOL)[GToolName][number]
}

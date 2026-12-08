import type { TAgentToolName } from '../../agent-tool/types/agent-tool.types.js'
import type { TAgentDocumentKind } from '../types/agent-document-kind.types.js'

export const AGENT_DOCUMENT_KINDS_BY_TOOL = {
  'finish-document': [],
  'submit-verdict': ['findings']
} as const satisfies Readonly<Record<TAgentToolName, readonly TAgentDocumentKind[]>>

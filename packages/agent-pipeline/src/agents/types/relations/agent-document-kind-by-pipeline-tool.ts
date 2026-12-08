import type { TAgentDocumentKind } from '../base/agent-document-kind.types.js'
import type { TAgentPipelineToolName } from '../base/agent-tool.types.js'

export const AGENT_DOCUMENT_KINDS_BY_PIPELINE_TOOL = {
  'finish-document': [],
  'submit-verdict': ['findings']
} as const satisfies Readonly<Record<TAgentPipelineToolName, readonly TAgentDocumentKind[]>>

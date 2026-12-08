import type { TAgentPipelineToolName } from '../../../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'
import type { TAgentDocumentKind } from '../types/agent-document-kind.types.js'

export const AGENT_DOCUMENT_KINDS_BY_PIPELINE_TOOL = {
  'finish-document': [],
  'submit-verdict': ['findings']
} as const satisfies Readonly<Record<TAgentPipelineToolName, readonly TAgentDocumentKind[]>>

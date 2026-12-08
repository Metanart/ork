import type { TAgentPipelineToolName } from '../../../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'

import type { AGENT_DOCUMENT_KINDS_BY_PIPELINE_TOOL } from './agent-document-kind-by-pipeline-tool.js'

export type TAgentDocumentKindByPipelineTool = {
  readonly [
    GToolName in TAgentPipelineToolName
  ]: (typeof AGENT_DOCUMENT_KINDS_BY_PIPELINE_TOOL)[GToolName][number]
}

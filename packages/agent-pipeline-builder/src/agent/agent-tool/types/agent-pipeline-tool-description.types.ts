import type { TAgentDocumentKind } from '../../agent-document/types/agent-document-kind.types.js'

import type { TAgentPipelineToolName } from './agent-tool.types.js'

export type TAgentPipelineToolDescriptions = Readonly<
  Record<
    TAgentPipelineToolName,
    (parameters: { readonly documentPaths: Readonly<Record<TAgentDocumentKind, string>> }) => string
  >
>

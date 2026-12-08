import type { TAgentDocumentKind } from '../../agent-document/types/agent-document-kind.types.js'

import type { TAgentToolName } from './agent-tool.types.js'

export type TAgentToolDescriptions = Readonly<
  Record<
    TAgentToolName,
    (parameters: { readonly documentPaths: Readonly<Record<TAgentDocumentKind, string>> }) => string
  >
>

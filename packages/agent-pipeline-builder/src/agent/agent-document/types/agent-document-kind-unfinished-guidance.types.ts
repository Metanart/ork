import type { TAgentDocumentKind } from './agent-document-kind.types.js'

export type TAgentDocumentKindUnfinishedGuidances = Readonly<
  Record<TAgentDocumentKind, string | undefined>
>

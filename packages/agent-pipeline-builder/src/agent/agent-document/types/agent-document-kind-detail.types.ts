import type { TAgentDocumentForm } from './agent-document-form.types.js'
import type { TAgentDocumentKind } from './agent-document-kind.types.js'

export type TAgentDocumentKindDetail = {
  readonly description: string
  readonly form?: TAgentDocumentForm
  readonly unfinishedGuidance?: string
}

export type TAgentDocumentKindDetails = Readonly<
  Record<TAgentDocumentKind, TAgentDocumentKindDetail>
>

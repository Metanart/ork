import type { TContractForm } from '@/contracts'

import type { AGENT_DOCUMENT_KINDS } from '../types/base/agent-document-kind.js'
import type { TAgentDocumentKind } from '../types/base/agent-document-kind.types.js'

export type TAgentDocumentKindWithForm = Extract<
  (typeof AGENT_DOCUMENT_KINDS)[TAgentDocumentKind],
  { readonly form: TContractForm }
>['kind']

export type TTitledDocumentKind = {
  readonly kind: TAgentDocumentKindWithForm
  readonly title: string
}

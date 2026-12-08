import type { TContractForm } from '@/contracts'

import type { AGENT_DOCUMENT_KINDS } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'
import type { TAgentDocumentKind } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'

export type TAgentDocumentKindWithForm = Extract<
  (typeof AGENT_DOCUMENT_KINDS)[TAgentDocumentKind],
  { readonly form: TContractForm }
>['kind']

export type TTitledDocumentKind = {
  readonly kind: TAgentDocumentKindWithForm
  readonly title: string
}

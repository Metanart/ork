import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type { TAgentRole } from '../roles/agent-roles.types.js'

export type TAgentWrittenDocumentKindsByRole = Readonly<
  Record<TAgentRole, readonly TWrittenDocumentKind[]>
>

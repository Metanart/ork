import type { TAgentRole } from '../../../../../agent-pipeline-builder/src/agent-role/agent-role.types.js'
import type { TAgentDocumentKindByRole } from '../relations/agent-document-kind-by-role.types.js'
import type { TAgentSpecializationByRole } from '../relations/agent-specialization-by-role.types.js'

export type TAgentProfile = {
  readonly [GRole in TAgentRole]: ([TAgentSpecializationByRole[GRole]] extends [never]
    ? { readonly role: GRole; readonly specialization?: never }
    : { readonly role: GRole; readonly specialization?: TAgentSpecializationByRole[GRole] }) & {
    readonly documents?: {
      readonly reads?: readonly TAgentDocumentKindByRole[GRole]['reads'][]
      readonly writes?: readonly TAgentDocumentKindByRole[GRole]['writes'][]
    }
  }
}[TAgentRole]

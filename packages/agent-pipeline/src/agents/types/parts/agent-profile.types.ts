import type { TAgentRole } from '../base/agent-role.types.js'
import type { TAgentSpecializationByRole } from '../relations/agent-specialization-by-role.types.js'

export type TAgentProfile = {
  readonly [GRole in TAgentRole]: [TAgentSpecializationByRole[GRole]] extends [never]
    ? { readonly role: GRole; readonly specialization?: never }
    : { readonly role: GRole; readonly specialization?: TAgentSpecializationByRole[GRole] }
}[TAgentRole]

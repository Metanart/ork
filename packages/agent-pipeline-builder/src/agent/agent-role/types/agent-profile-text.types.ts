import type { TAgentSpecialization } from '../../agent-specialization/types/agent-specialization.types.js'

import type { TAgentRole } from './agent-role.types.js'

export type TAgentProfileTexts = {
  readonly role: (parameters: { readonly role: TAgentRole; readonly description: string }) => string
  readonly specialization: (parameters: {
    readonly specialization: TAgentSpecialization
    readonly description: string
  }) => string
}

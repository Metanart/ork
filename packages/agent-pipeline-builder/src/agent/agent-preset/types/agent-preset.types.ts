import type { TAgentDocumentKind } from '../../agent-document/types/agent-document-kind.types.js'
import type { TAgentRole } from '../../agent-role/types/agent-role.types.js'
import type { TAgentModelPath } from '../../agent-settings/types/agent-settings.types.js'
import type { TAgentSpecializationByRole } from '../../agent-specialization/relations/agent-specialization-by-role.types.js'
import type { TAgentSpecialization } from '../../agent-specialization/types/agent-specialization.types.js'

export type TAgentPresetDefinition = {
  readonly [GRole in TAgentRole]: {
    readonly name: string
    readonly role: GRole
    readonly specializations: readonly TAgentSpecializationByRole[GRole][]
    readonly model: TAgentModelPath
  }
}[TAgentRole]

export type TAgentPreset = {
  readonly name: string
  readonly role: TAgentRole
  readonly roleDescription: string
  readonly specializations: readonly {
    readonly specialization: TAgentSpecialization
    readonly description: string
  }[]
  readonly model: TAgentModelPath
  readonly documentKinds: {
    readonly reads: readonly TAgentDocumentKind[]
    readonly writes: readonly TAgentDocumentKind[]
  }
}

import type {
  TDocumentKindUnfinishedInstructions,
  TWrittenDocumentKind
} from '../../document/kinds/document-kinds.types.js'
import type { TAgentRole, TAgentRoleInstructions } from '../roles/agent-roles.types.js'
import type {
  TAgentSessionLimitMaximums,
  TAgentSessionLimitSettings
} from '../scopes/session/limits/agent-session-limits.types.js'
import type {
  TAgentSpecialization,
  TAgentSpecializationInstructions
} from '../specializations/agent-specializations.types.js'
import type { TAgentTool } from '../tools/agent-tools.types.js'

export type TAgentSessionPresetDefinition = {
  limits?: Partial<TAgentSessionLimitMaximums>
}

export type TAgentSessionPreset = {
  limits: TAgentSessionLimitSettings
}

export type TAgentPresetDefinition = {
  role: TAgentRole
  specialization?: TAgentSpecialization
  tools?: readonly TAgentTool[]
  writtenDocumentKinds?: readonly TWrittenDocumentKind[]
  session?: TAgentSessionPresetDefinition
}

export type TAgentPresetBuildOptions = {
  roleInstructions?: Partial<TAgentRoleInstructions>
  specializationInstructions?: Partial<TAgentSpecializationInstructions>
  documentKindUnfinishedInstructions?: Partial<TDocumentKindUnfinishedInstructions>
}

export type TAgentPreset = {
  role: TAgentRole
  specialization: TAgentSpecialization | null
  tools: readonly TAgentTool[]
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
  session: TAgentSessionPreset
  instructions: string
}

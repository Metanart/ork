import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type { TAgentRole, TAgentRoleInstructions } from '../roles/agent-roles.types.js'
import type {
  TAgentSpecialization,
  TAgentSpecializationInstructions
} from '../specializations/agent-specializations.types.js'
import type { TAgentTool } from '../tools/agent-tools.types.js'

export type TAgentPresetDefinition = {
  role: TAgentRole
  specialization?: TAgentSpecialization
  tools?: readonly TAgentTool[]
  writtenDocumentKinds?: readonly TWrittenDocumentKind[]
}

export type TAgentPresetBuildOptions = {
  roleInstructions?: Partial<TAgentRoleInstructions>
  specializationInstructions?: Partial<TAgentSpecializationInstructions>
}

export type TAgentPreset = {
  role: TAgentRole
  specialization: TAgentSpecialization | null
  tools: readonly TAgentTool[]
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
  instructions: string
}

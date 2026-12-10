import type {
  TDocumentKindUnfinishedInstructions,
  TWrittenDocumentKind
} from '../../document/kinds/document-kinds.types.js'
import type { TAgentRole, TAgentRoleInstructions } from '../roles/agent-roles.types.js'
import type {
  TAgentSessionLimitInstructions,
  TAgentSessionLimitMaximums,
  TAgentSessionLimitSettings,
  TAgentSessionLimitStopEffects
} from '../scopes/session/limits/agent-session-limits.types.js'
import type {
  TAgentSessionNoticeDefinitions,
  TAgentSessionNoticeInstructions,
  TAgentSessionNoticeSettings
} from '../scopes/session/notices/agent-session-notices.types.js'
import type { TAgentSessionStopEffectInstructions } from '../scopes/session/stops/agent-session-stop-effects.types.js'
import type {
  TAgentSessionStepLimitInstructions,
  TAgentSessionStepLimitMaximums,
  TAgentSessionStepLimitSettings,
  TAgentSessionStepLimitStopEffects
} from '../scopes/step/limits/agent-step-limits.types.js'
import type {
  TAgentToolCallLimitInstructions,
  TAgentToolCallLimitMaximums,
  TAgentToolCallLimitSettings,
  TAgentToolCallLimitStopEffects
} from '../scopes/tool-call/limits/agent-tool-call-limits.types.js'
import type {
  TAgentSpecialization,
  TAgentSpecializationInstructions
} from '../specializations/agent-specializations.types.js'
import type { TAgentTool } from '../tools/agent-tools.types.js'

export type TAgentSessionPresetDefinition = {
  limits?: Partial<TAgentSessionLimitMaximums>
  limitStopEffects?: Partial<TAgentSessionLimitStopEffects>
  notices?: TAgentSessionNoticeDefinitions
}

export type TAgentSessionPreset = {
  limits: TAgentSessionLimitSettings
  notices: TAgentSessionNoticeSettings
}

export type TAgentStepPresetDefinition = {
  limits?: Partial<TAgentSessionStepLimitMaximums>
  limitStopEffects?: Partial<TAgentSessionStepLimitStopEffects>
}

export type TAgentStepPreset = {
  limits: TAgentSessionStepLimitSettings
}

export type TAgentToolCallPresetDefinition = {
  limits?: Partial<TAgentToolCallLimitMaximums>
  limitStopEffects?: Partial<TAgentToolCallLimitStopEffects>
}

export type TAgentToolCallPreset = {
  limits: TAgentToolCallLimitSettings
}

export type TAgentPresetDefinition = {
  role: TAgentRole
  specialization?: TAgentSpecialization
  tools?: readonly TAgentTool[]
  writtenDocumentKinds?: readonly TWrittenDocumentKind[]
  session?: TAgentSessionPresetDefinition
  step?: TAgentStepPresetDefinition
  toolCall?: TAgentToolCallPresetDefinition
}

export type TAgentPresetBuildOptions = {
  roleInstructions?: Partial<TAgentRoleInstructions>
  specializationInstructions?: Partial<TAgentSpecializationInstructions>
  documentKindUnfinishedInstructions?: Partial<TDocumentKindUnfinishedInstructions>
  sessionLimitInstructions?: Partial<TAgentSessionLimitInstructions>
  stepLimitInstructions?: Partial<TAgentSessionStepLimitInstructions>
  toolCallLimitInstructions?: Partial<TAgentToolCallLimitInstructions>
  sessionStopEffectInstructions?: Partial<TAgentSessionStopEffectInstructions>
  sessionNoticeInstructions?: Partial<TAgentSessionNoticeInstructions>
}

export type TAgentPreset = {
  role: TAgentRole
  specialization: TAgentSpecialization | null
  tools: readonly TAgentTool[]
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
  session: TAgentSessionPreset
  step: TAgentStepPreset
  toolCall: TAgentToolCallPreset
  instructions: string
}

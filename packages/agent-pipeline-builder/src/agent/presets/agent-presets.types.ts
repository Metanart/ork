import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type { TDocumentKindFormDefinitionByKind } from '../../document/presets/document-kind-presets.types.js'
import type {
  TAgentCapability,
  TAgentCapabilityInstructions
} from '../capabilities/agent-capabilities.types.js'
import type {
  TAgentModelEffort,
  TAgentModelNameByTier,
  TAgentModelTier
} from '../models/agent-models.types.js'
import type { TAgentRole, TAgentRoleInstructions } from '../roles/agent-roles.types.js'
import type {
  TAgentSessionCompactionDefinition,
  TAgentSessionCompactionSetting
} from '../scopes/session/compaction/agent-session-compaction.types.js'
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
  TAgentSessionStepLimitStopEffects,
  TAgentSessionStepLimitWarningInstructions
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
import type {
  TAgentTool,
  TAgentToolDescriptions,
  TAgentToolPreset
} from '../tools/agent-tools.types.js'

export type TAgentModelPresetDefinition<GModelName extends string = string> = {
  name?: GModelName
  tier?: TAgentModelTier | null
  fallbackNames?: readonly GModelName[]
  effort?: TAgentModelEffort | null
  temperature?: number
}

export type TAgentModelPreset<GModelName extends string = string> = {
  name: GModelName | null
  tier: TAgentModelTier | null
  fallbackNames: readonly GModelName[]
  effort: TAgentModelEffort | null
  temperature: number | null
}

export type TAgentSessionPresetDefinition = {
  limits?: Partial<TAgentSessionLimitMaximums>
  limitStopEffects?: Partial<TAgentSessionLimitStopEffects>
  notices?: TAgentSessionNoticeDefinitions
  compaction?: TAgentSessionCompactionDefinition | null
}

export type TAgentSessionPreset = {
  limits: TAgentSessionLimitSettings
  notices: TAgentSessionNoticeSettings
  compaction: TAgentSessionCompactionSetting | null
}

export type TAgentSessionPresetBuildParameters = {
  sessionDefinition: TAgentSessionPresetDefinition
  stepLimitSettings: TAgentSessionStepLimitSettings
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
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

export type TAgentToolPresetBuildParameters = {
  role: TAgentRole
  tools: readonly TAgentTool[]
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
}

export type TAgentToolSchemas = Pick<TAgentToolPreset, 'inputSchema' | 'outputSchema'>

export type TAgentPresetDefinition<GModelName extends string = string> = {
  role: TAgentRole
  specialization?: TAgentSpecialization
  model?: TAgentModelPresetDefinition<GModelName>
  tools?: readonly TAgentTool[]
  capabilities?: readonly TAgentCapability[]
  writtenDocumentKinds?: readonly TWrittenDocumentKind[]
  session?: TAgentSessionPresetDefinition
  step?: TAgentStepPresetDefinition
  toolCall?: TAgentToolCallPresetDefinition
}

type TAgentModelPresetDefinitionModelName<GModelDefinition> =
  | (GModelDefinition extends { name?: infer GModelName } ? Extract<GModelName, string> : never)
  | (GModelDefinition extends { fallbackNames?: infer GFallbackNames }
      ? GFallbackNames extends readonly (infer GModelName)[]
        ? Extract<GModelName, string>
        : never
      : never)

export type TAgentPresetDefinitionModelName<GDefinition> = GDefinition extends {
  model?: infer GModelDefinition
}
  ? TAgentModelPresetDefinitionModelName<NonNullable<GModelDefinition>>
  : never

export type TAgentPresetDefinitionByRole = {
  readonly [GRole in TAgentRole]: TAgentPresetDefinition & { role: GRole }
}

export type TAgentPresetBuildOptions<GModelName extends string = string> = {
  modelNameByTier?: TAgentModelNameByTier<GModelName>
  roleInstructions?: Partial<TAgentRoleInstructions>
  specializationInstructions?: Partial<TAgentSpecializationInstructions>
  documentKindForms?: TDocumentKindFormDefinitionByKind
  toolDescriptions?: Partial<TAgentToolDescriptions>
  sessionLimitInstructions?: Partial<TAgentSessionLimitInstructions>
  stepLimitInstructions?: Partial<TAgentSessionStepLimitInstructions>
  toolCallLimitInstructions?: Partial<TAgentToolCallLimitInstructions>
  sessionStopEffectInstructions?: Partial<TAgentSessionStopEffectInstructions>
  sessionNoticeInstructions?: Partial<TAgentSessionNoticeInstructions>
  /** What the instructions of an agent with the handover notice say beforehand about a stop of its session. `null` leaves it out. */
  sessionStopAnnouncementInstructions?: string | null
  /** What the instructions of an agent that writes documents say about writing and finishing them. `null` leaves it out. */
  writtenDocumentInstructions?: string | null
  capabilityInstructions?: Partial<TAgentCapabilityInstructions>
  sessionCompactionInstructions?: string | null
  stepLimitWarningInstructions?: Partial<TAgentSessionStepLimitWarningInstructions>
}

export type TAgentPreset<GModelName extends string = string> = {
  role: TAgentRole
  specialization: TAgentSpecialization | null
  model: TAgentModelPreset<GModelName>
  tools: readonly TAgentToolPreset[]
  capabilities: readonly TAgentCapability[]
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
  session: TAgentSessionPreset
  step: TAgentStepPreset
  toolCall: TAgentToolCallPreset
  /** What the capabilities of the agent let it do in the work folder. An adapter gives it to a session that has a work folder, next to where the folder is. `null` for an agent without capabilities. */
  workFolderInstructions: string | null
  instructions: string
}

export type TAgentPresetByName<GModelName extends string = string> = Readonly<
  Record<string, TAgentPreset<GModelName>>
>

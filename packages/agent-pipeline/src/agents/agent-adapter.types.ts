import type { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'

import type {
  TAgentPreset,
  TAgentPresetByName,
  TDocumentKindPresetByKind
} from '@metanart/agent-pipeline-builder'

export type TAgentModelResolver = (modelName: string) => MastraModelConfig

export type TCreateAgentFromPresetOptions = {
  readonly agentPresetName: string
  readonly agentPreset: TAgentPreset
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  readonly resolveModel?: TAgentModelResolver
  readonly platform?: NodeJS.Platform
}

export type TRefuseUnenforcedAgentLimitsOptions = Pick<
  TCreateAgentFromPresetOptions,
  'agentPresetName' | 'agentPreset'
>

type TAgentSessionLimitSettings = TAgentPreset['session']['limits']

type TAgentToolCallLimitSettings = TAgentPreset['toolCall']['limits']

export type TEnforcedAgentLimit =
  | {
      readonly scope: 'agent-session'
      readonly limit: keyof TAgentSessionLimitSettings
      readonly stopEffect: NonNullable<
        TAgentSessionLimitSettings[keyof TAgentSessionLimitSettings]
      >['stopEffect']
    }
  | {
      readonly scope: 'agent-tool-call'
      readonly limit: keyof TAgentToolCallLimitSettings
      readonly stopEffect: NonNullable<
        TAgentToolCallLimitSettings[keyof TAgentToolCallLimitSettings]
      >['stopEffect']
    }

export type TAgentLimitScopeSettings = {
  readonly scope: TEnforcedAgentLimit['scope']
  readonly limitSettings: Readonly<Record<string, { readonly stopEffect: string } | null>>
}

export type TCreateAgentsFromPresetsOptions = {
  readonly agentPresetByName: TAgentPresetByName
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  readonly resolveModel?: TAgentModelResolver
}

export type TAgentByName = Record<string, Agent>

export type TAgentAdapterErrorCode =
  | 'AGENT_LIMIT_NOT_ENFORCED'
  | 'GIVEN_DOCUMENT_MISSING'
  | 'GIVEN_DOCUMENT_NAME_TAKEN'
  | 'MODEL_NAME_MISSING'
  | 'TOOL_NOT_SUPPORTED'
  | 'VERDICT_NOT_KNOWN'

export type TAgentAdapterErrorDetails = Readonly<Record<string, string>>

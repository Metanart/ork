import type { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'

import type { TAgentPreset, TAgentPresetByName } from '@metanart/agent-pipeline-builder'

export type TAgentModelResolver = (modelName: string) => MastraModelConfig

export type TCreateAgentFromPresetOptions = {
  readonly agentPresetName: string
  readonly agentPreset: TAgentPreset
  readonly resolveModel?: TAgentModelResolver
}

export type TCreateAgentsFromPresetsOptions = {
  readonly agentPresetByName: TAgentPresetByName
  readonly resolveModel?: TAgentModelResolver
}

export type TAgentByName = Record<string, Agent>

export type TAgentAdapterErrorCode = 'MODEL_NAME_MISSING'

export type TAgentAdapterErrorDetails = Readonly<Record<string, string>>

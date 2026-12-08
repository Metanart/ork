import type { TAgentEffort } from './types/base/agent-settings.types.js'
import type { TAgentPipelineToolName } from './types/base/agent-tool.types.js'

export type TAgentCacheTimeToLive = '5m' | '1h'

export type TAgentStopWarning = {
  readonly stepNumber?: number
  readonly tokenCount?: number
  readonly elapsedMilliseconds?: number
  readonly text: string
}

export type TAgentAnthropicOptions = {
  readonly effort?: TAgentEffort
  readonly cacheControl?: { readonly type: 'ephemeral'; readonly ttl: TAgentCacheTimeToLive }
}

export type TAgentRuntime = {
  readonly maxStepCount?: number
  readonly maxTokenCount?: number
  readonly maxDurationMilliseconds?: number
  readonly maxOutputTokenCount?: number
  readonly stopWarning?: TAgentStopWarning
  readonly anthropicOptions: TAgentAnthropicOptions
  readonly pipelineToolNames: readonly TAgentPipelineToolName[]
}

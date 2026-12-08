import type { TAgentOngoingHandler } from '../../../../agent-pipeline-builder/src/agent/agent-ongoing-handler.types.js'
import type { TAgentEffort } from '../../../../agent-pipeline-builder/src/agent/agent-settings.types.js'
import type { TAgentStopMode } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop.types.js'
import type { TAgentStopEffect } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop-effect.types.js'
import type { TAgentPipelineToolName } from '../../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'
import type { TAgentAfterStopHandler } from '../types/relations/agent-stop-handler-by-mode.types.js'

export type TAgentCacheTimeToLive = '5m' | '1h'

export type TAgentSessionMeasure = 'stepNumber' | 'tokenCount' | 'elapsedMilliseconds'

export type TAgentStopWarning = {
  readonly threshold: number
  readonly text?: string
}

export type TAgentSessionLimitRule = {
  readonly measure: TAgentSessionMeasure
  readonly maximum: number
  readonly warning?: TAgentStopWarning
  readonly mode: TAgentStopMode
  readonly effect: TAgentStopEffect
  readonly afterStop: readonly TAgentAfterStopHandler[]
}

export type TAgentSessionOngoingRule = {
  readonly handler: TAgentOngoingHandler
  readonly stepInterval: number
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
  readonly sessionLimitRules: readonly TAgentSessionLimitRule[]
  readonly sessionOngoingRules: readonly TAgentSessionOngoingRule[]
  readonly anthropicOptions: TAgentAnthropicOptions
  readonly pipelineToolNames: readonly TAgentPipelineToolName[]
}

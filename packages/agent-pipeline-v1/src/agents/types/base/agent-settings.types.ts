import type { ModelForProvider } from '@mastra/core/llm'

import type { TAgentToolName } from './agent-tool.types.js'

export type TAnthropicModelId = ModelForProvider<'anthropic'>

export type TAnthropicModelPath = `anthropic/${TAnthropicModelId}`

export type TAgentModelPath = TAnthropicModelPath

export type TAgentEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

/** What the model returns of its thinking. Thinking happens and is paid the same in every case. */
export type TAgentThinkingDisplay =
  /** Thinking blocks come with empty text. */
  | 'omitted'
  /** Thinking blocks carry a readable summary of the reasoning. */
  | 'summarized'
  /** Thinking blocks carry only short progress notes between tool calls. */
  | 'updates'

/** Whether the model may call tools in the step. */
export type TAgentToolChoice =
  /** The model decides itself whether to call a tool. */
  | 'auto'
  /** The model answers with text only and calls no tool. */
  | 'none'

/** How fast the model writes its output. */
export type TAgentSpeed =
  /** The usual speed at the usual price. */
  | 'standard'
  /** Faster output at a higher price. */
  | 'fast'

/** Where the model runs. */
export type TAgentInferenceGeography =
  /** Any region the provider chooses. */
  | 'global'
  /** Only the United States. */
  | 'us'

export type TAgentSettings = {
  /** How much the model thinks before it answers. */
  readonly effort?: TAgentEffort
  /** What the model returns of its thinking. */
  readonly thinkingDisplay?: TAgentThinkingDisplay
  /** Tools the model may call in the step. */
  readonly activeToolNames?: readonly TAgentToolName[]
  /** Whether the model may call tools in the step. */
  readonly toolChoice?: TAgentToolChoice
  /** Whether one answer of the model may hold several tool calls. */
  readonly canCallToolsInParallel?: boolean
  /** JSON Schema the final answer of the model must match. */
  readonly outputSchema?: Readonly<Record<string, unknown>>
  /** Token budget the model itself sees and plans by, sent as the Anthropic task budget. */
  readonly taskBudgetTokenCount?: number
  /** How long the cached prefix of the prompt lives after its last use. */
  readonly promptCacheLifetimeMinutes?: 5 | 60
  /** Input token count at which the earlier context is summarized into a shorter one. */
  readonly compactionTriggerTokenCount?: number
  /** Whether the results of old tool calls are cleared from the context before the model sees it. */
  readonly shouldClearOldToolResults?: boolean
  /** How fast the model writes its output. */
  readonly speed?: TAgentSpeed
  /** Models that take over the request, in order, when the model refuses it. */
  readonly refusalFallbackModels?: readonly TAgentModelPath[]
  /** Where the model runs. */
  readonly inferenceGeography?: TAgentInferenceGeography
  /** Strings that end the output of the model when it writes one of them. */
  readonly stopSequences?: readonly string[]
}

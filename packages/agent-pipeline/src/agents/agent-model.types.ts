import type { ModelForProvider } from '@mastra/core/llm'

export type TAnthropicModelId = ModelForProvider<'anthropic'>

export type TAnthropicModelPath = `anthropic/${TAnthropicModelId}`

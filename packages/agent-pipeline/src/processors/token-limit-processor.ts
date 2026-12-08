import type { InputProcessor } from '@mastra/core/processors'

interface ITokenLimitProcessorOptions {
  readonly maxTokenCount: number
}

export function createTokenLimitProcessor({
  maxTokenCount
}: ITokenLimitProcessorOptions): InputProcessor {
  return {
    id: 'token-limit',
    processInputStep: async ({ steps, abort }) => {
      const usedTokenCount = steps.reduce((sum, step) => sum + (step.usage.totalTokens ?? 0), 0)
      if (usedTokenCount >= maxTokenCount) {
        abort(
          `The session used ${String(usedTokenCount)} tokens and its limit is ${String(maxTokenCount)}`,
          { metadata: { usedTokenCount, maxTokenCount } }
        )
      }
    }
  }
}

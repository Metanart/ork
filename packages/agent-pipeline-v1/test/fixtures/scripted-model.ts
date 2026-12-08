import type { MastraModelConfig } from '@mastra/core/llm'

export interface IScriptedToolCall {
  readonly toolName: string
  readonly toolInput: Readonly<Record<string, unknown>>
}

export interface IScriptedHang {
  readonly isHanging: true
}

export interface IScriptedFailure {
  readonly isFailing: true
}

export type TScriptedReply = string | IScriptedToolCall | IScriptedHang | IScriptedFailure

export const HANGING_REPLY: IScriptedHang = { isHanging: true }

export const FAILING_REPLY: IScriptedFailure = { isFailing: true }

function waitForAbort(abortSignal: AbortSignal | undefined): Promise<never> {
  return new Promise((_resolve, reject) => {
    abortSignal?.addEventListener('abort', () => {
      reject(abortSignal.reason)
    })
  })
}

export function createScriptedModel(
  replies: readonly TScriptedReply[],
  receivedPrompts: string[] = [],
  receivedProviderOptions: unknown[] = [],
  receivedMaxOutputTokens: (number | undefined)[] = []
): MastraModelConfig {
  let callCount = 0
  return {
    specificationVersion: 'v2',
    provider: 'scripted-provider',
    modelId: 'scripted-model',
    supportedUrls: {},
    doGenerate: async ({ prompt, providerOptions, maxOutputTokens, abortSignal }) => {
      receivedPrompts.push(JSON.stringify(prompt))
      receivedProviderOptions.push(providerOptions)
      receivedMaxOutputTokens.push(maxOutputTokens)
      const reply = replies[Math.min(callCount, replies.length - 1)] ?? ''
      callCount += 1
      const usage = { inputTokens: 10, outputTokens: 20, totalTokens: 30 }
      if (typeof reply !== 'string' && 'isHanging' in reply) {
        return waitForAbort(abortSignal)
      }
      if (typeof reply !== 'string' && 'isFailing' in reply) {
        throw new Error('The scripted model failed')
      }
      if (typeof reply === 'string') {
        return {
          content: [{ type: 'text', text: reply }],
          finishReason: 'stop',
          usage,
          warnings: []
        }
      }
      return {
        content: [
          {
            type: 'tool-call',
            toolCallId: `tool-call-${String(callCount)}`,
            toolName: reply.toolName,
            input: JSON.stringify(reply.toolInput)
          }
        ],
        finishReason: 'tool-calls',
        usage,
        warnings: []
      }
    },
    doStream: async () => {
      throw new Error('The scripted model does not stream')
    }
  }
}

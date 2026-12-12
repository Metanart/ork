import { vi } from 'vitest'
import type { MastraModelConfig } from '@mastra/core/llm'

export type TScriptedToolCall = {
  readonly toolName: string
  readonly input: unknown
}

export type TScriptedAnswer =
  { readonly text: string } | { readonly toolCalls: readonly TScriptedToolCall[] }

export type TScriptedModel = {
  readonly model: MastraModelConfig
  readonly prompts: unknown[][]
  readonly toolNamesByCall: string[][]
}

export type TScriptedUsage = {
  readonly inputTokens: number
  readonly outputTokens: number
  readonly totalTokens: number
  readonly cachedInputTokens?: number
}

const USAGE: TScriptedUsage = { inputTokens: 12, outputTokens: 5, totalTokens: 17 }
const ANSWER_AFTER_THE_SCRIPT: TScriptedAnswer = { text: 'The script has ended.' }

export function createScriptedModel(
  answers: readonly TScriptedAnswer[],
  usage: TScriptedUsage = USAGE,
  agentStepDuration = 0
): TScriptedModel {
  const prompts: unknown[][] = []
  const toolNamesByCall: string[][] = []

  function takeAnswer(
    prompt: readonly unknown[],
    tools: readonly { readonly name: string }[] = []
  ): TScriptedAnswer {
    const answer = answers[prompts.length] ?? ANSWER_AFTER_THE_SCRIPT
    prompts.push([...prompt])
    toolNamesByCall.push(tools.map((tool) => tool.name))
    if (agentStepDuration > 0) {
      vi.advanceTimersByTime(agentStepDuration)
    }
    return answer
  }

  function formatToolCallId(toolCallIndex: number): string {
    return 'tool-call-' + String(prompts.length) + '-' + String(toolCallIndex)
  }

  const model: MastraModelConfig = {
    specificationVersion: 'v2',
    provider: 'test-provider',
    modelId: 'test-model',
    supportedUrls: {},
    doGenerate: async ({ prompt, tools }) => {
      const answer = takeAnswer(prompt, tools)
      if ('text' in answer) {
        return {
          content: [{ type: 'text', text: answer.text }],
          finishReason: 'stop',
          usage,
          warnings: []
        }
      }
      return {
        content: answer.toolCalls.map((toolCall, toolCallIndex) => ({
          type: 'tool-call',
          toolCallId: formatToolCallId(toolCallIndex),
          toolName: toolCall.toolName,
          input: JSON.stringify(toolCall.input)
        })),
        finishReason: 'tool-calls',
        usage,
        warnings: []
      }
    },
    doStream: async ({ prompt, tools }) => {
      const answer = takeAnswer(prompt, tools)
      return {
        stream: new ReadableStream({
          start(controller) {
            controller.enqueue({ type: 'stream-start', warnings: [] })
            if ('text' in answer) {
              controller.enqueue({ type: 'text-start', id: 'answer' })
              controller.enqueue({ type: 'text-delta', id: 'answer', delta: answer.text })
              controller.enqueue({ type: 'text-end', id: 'answer' })
              controller.enqueue({ type: 'finish', finishReason: 'stop', usage })
            } else {
              answer.toolCalls.forEach((toolCall, toolCallIndex) => {
                controller.enqueue({
                  type: 'tool-call',
                  toolCallId: formatToolCallId(toolCallIndex),
                  toolName: toolCall.toolName,
                  input: JSON.stringify(toolCall.input)
                })
              })
              controller.enqueue({ type: 'finish', finishReason: 'tool-calls', usage })
            }
            controller.close()
          }
        })
      }
    }
  }

  return { model, prompts, toolNamesByCall }
}

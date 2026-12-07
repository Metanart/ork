import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'

import { createTokenLimitProcessor } from './token-limit-processor.js'

const TOKEN_COUNT_OF_STEP = 30

async function runSession(replies: readonly TScriptedReply[], maxTokenCount: number) {
  const prompts: string[] = []
  const agent = new Agent({
    id: 'session-agent',
    name: 'Session agent',
    instructions: 'Do the task.',
    model: createScriptedModel(replies, prompts),
    tools: { noteTool },
    inputProcessors: [createTokenLimitProcessor({ maxTokenCount })],
    defaultOptions: { maxSteps: 10 }
  })
  const response = await agent.generate('Write a sum function.')
  return { prompts, tripwire: response.tripwire }
}

describe('createTokenLimitProcessor', () => {
  it('stops the session before the step at which it has used the max token count', async () => {
    const { prompts, tripwire } = await runSession([noteToolCall], 3 * TOKEN_COUNT_OF_STEP)

    expect(prompts).toHaveLength(3)
    expect(tripwire).toMatchObject({
      processorId: 'token-limit',
      metadata: {
        usedTokenCount: 3 * TOKEN_COUNT_OF_STEP,
        maxTokenCount: 3 * TOKEN_COUNT_OF_STEP
      }
    })
  })

  it('does not stop a session that stays under the max token count', async () => {
    const { tripwire } = await runSession([noteToolCall, 'Done.'], 3 * TOKEN_COUNT_OF_STEP)

    expect(tripwire).toBeUndefined()
  })
})

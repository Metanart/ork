import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { noteTool, noteToolCall } from '../../../test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '../../../test/fixtures/scripted-model.js'
import { HANDOVER_FILE_NAME } from '../handover-file.js'

import { createHandoverReminderProcessor } from './handover-reminder-processor.js'

interface ISessionOptions {
  readonly replies: readonly TScriptedReply[]
  readonly reminderStepNumber?: number
  readonly reminderTokenCount?: number
  readonly maxTokenCount?: number
}

interface ISession {
  prompts: string[]
  tripwire: unknown
}

const TOKEN_COUNT_OF_STEP = 30

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(HANDOVER_FILE_NAME).length - 1
}

async function runSession({
  replies,
  reminderStepNumber = 9,
  reminderTokenCount = 10_000,
  maxTokenCount = 10_000
}: ISessionOptions): Promise<ISession> {
  const prompts: string[] = []
  const agent = new Agent({
    id: 'developer-agent',
    name: 'Developer',
    instructions: 'Do the task.',
    model: createScriptedModel(replies, prompts),
    tools: { noteTool },
    inputProcessors: [
      createHandoverReminderProcessor({ reminderStepNumber, reminderTokenCount, maxTokenCount })
    ],
    defaultOptions: { maxSteps: 10 }
  })
  const response = await agent.generate('Write a sum function.')
  return { prompts, tripwire: response.tripwire }
}

describe('createHandoverReminderProcessor', () => {
  it('sends no reminder before the reminder step', async () => {
    const { prompts } = await runSession({
      replies: [noteToolCall, noteToolCall, noteToolCall, 'Done.'],
      reminderStepNumber: 2
    })

    expect(countReminders(prompts[0])).toBe(0)
    expect(countReminders(prompts[1])).toBe(0)
  })

  it('sends the reminder to the model at the reminder step', async () => {
    const { prompts } = await runSession({
      replies: [noteToolCall, noteToolCall, noteToolCall, 'Done.'],
      reminderStepNumber: 2
    })

    expect(countReminders(prompts[2])).toBe(1)
  })

  it('keeps one reminder in the steps after the reminder step', async () => {
    const { prompts } = await runSession({
      replies: [noteToolCall, noteToolCall, noteToolCall, noteToolCall, 'Done.'],
      reminderStepNumber: 2
    })

    expect(prompts).toHaveLength(5)
    expect(countReminders(prompts[4])).toBe(1)
  })

  it('sends no reminder to a session that ends before the reminder step', async () => {
    const { prompts } = await runSession({
      replies: [noteToolCall, 'Done.'],
      reminderStepNumber: 2
    })

    expect(prompts).toHaveLength(2)
    expect(countReminders(prompts[1])).toBe(0)
  })

  it('sends the reminder at the first step after the session used the reminder token count', async () => {
    const { prompts } = await runSession({
      replies: [noteToolCall, noteToolCall, noteToolCall, 'Done.'],
      reminderTokenCount: 2 * TOKEN_COUNT_OF_STEP
    })

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('keeps one reminder when the session reaches both the reminder token count and the reminder step', async () => {
    const { prompts } = await runSession({
      replies: [noteToolCall, noteToolCall, noteToolCall, noteToolCall, 'Done.'],
      reminderTokenCount: 2 * TOKEN_COUNT_OF_STEP,
      reminderStepNumber: 3
    })

    expect(prompts).toHaveLength(5)
    expect(countReminders(prompts[4])).toBe(1)
  })

  it('stops the session before the step at which it has used the max token count', async () => {
    const { prompts, tripwire } = await runSession({
      replies: [noteToolCall],
      maxTokenCount: 3 * TOKEN_COUNT_OF_STEP
    })

    expect(prompts).toHaveLength(3)
    expect(tripwire).toMatchObject({
      processorId: 'handover-reminder',
      metadata: {
        usedTokenCount: 3 * TOKEN_COUNT_OF_STEP,
        maxTokenCount: 3 * TOKEN_COUNT_OF_STEP
      }
    })
  })

  it('does not stop a session that stays under the max token count', async () => {
    const { tripwire } = await runSession({
      replies: [noteToolCall, 'Done.'],
      maxTokenCount: 3 * TOKEN_COUNT_OF_STEP
    })

    expect(tripwire).toBeUndefined()
  })
})

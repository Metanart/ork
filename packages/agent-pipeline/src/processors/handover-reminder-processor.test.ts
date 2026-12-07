import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { CONTRACT_FILES } from '@/contracts'
import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'

import { createHandoverReminderProcessor } from './handover-reminder-processor.js'

interface ISessionOptions {
  readonly replies: readonly TScriptedReply[]
  readonly reminderStepNumber?: number
  readonly reminderTokenCount?: number
}

interface ISession {
  prompts: string[]
}

const TOKEN_COUNT_OF_STEP = 30

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(CONTRACT_FILES.handover.fileName).length - 1
}

async function runSession({
  replies,
  reminderStepNumber = 9,
  reminderTokenCount = 10_000
}: ISessionOptions): Promise<ISession> {
  const prompts: string[] = []
  const agent = new Agent({
    id: 'developer-agent',
    name: 'Developer',
    instructions: 'Do the task.',
    model: createScriptedModel(replies, prompts),
    tools: { noteTool },
    inputProcessors: [createHandoverReminderProcessor({ reminderStepNumber, reminderTokenCount })],
    defaultOptions: { maxSteps: 10 }
  })
  await agent.generate('Write a sum function.')
  return { prompts }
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
})

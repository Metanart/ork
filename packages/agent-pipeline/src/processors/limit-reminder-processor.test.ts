import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'
import { createWaitToolCall, waitTool } from '@/test/fixtures/wait-tool.js'

import { createLimitReminderProcessor } from './limit-reminder-processor.js'

interface ISessionOptions {
  readonly replies: readonly TScriptedReply[]
  readonly reminderStepNumber?: number
  readonly reminderTokenCount?: number
  readonly reminderElapsedMilliseconds?: number
}

interface ISession {
  prompts: string[]
}

const TOKEN_COUNT_OF_STEP = 30
const REMINDER = 'Wrap up the session.'
const WAIT_MILLISECONDS = 60_000

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(REMINDER).length - 1
}

async function runSession({ replies, ...thresholds }: ISessionOptions): Promise<ISession> {
  const prompts: string[] = []
  const agent = new Agent({
    id: 'developer-agent',
    name: 'Developer',
    instructions: 'Do the task.',
    model: createScriptedModel(replies, prompts),
    tools: { noteTool, waitTool },
    inputProcessors: [
      createLimitReminderProcessor({
        ...thresholds,
        reminder: REMINDER
      })
    ],
    defaultOptions: { maxSteps: 10 }
  })
  await agent.generate('Write a sum function.')
  return { prompts }
}

describe('createLimitReminderProcessor', () => {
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

  it('sends the reminder at the first step after the session ran for the reminder time', async () => {
    const waitCall = createWaitToolCall(WAIT_MILLISECONDS)
    const { prompts } = await runSession({
      replies: [waitCall, waitCall, noteToolCall, 'Done.'],
      reminderElapsedMilliseconds: 2 * WAIT_MILLISECONDS
    })

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('keeps one reminder when the session reaches the reminder time, the reminder token count and the reminder step', async () => {
    const waitCall = createWaitToolCall(WAIT_MILLISECONDS)
    const { prompts } = await runSession({
      replies: [waitCall, waitCall, waitCall, waitCall, 'Done.'],
      reminderElapsedMilliseconds: WAIT_MILLISECONDS,
      reminderTokenCount: 2 * TOKEN_COUNT_OF_STEP,
      reminderStepNumber: 3
    })

    expect(prompts).toHaveLength(5)
    expect(countReminders(prompts[4])).toBe(1)
  })

  it('sends no reminder to a session without reminder thresholds', async () => {
    const waitCall = createWaitToolCall(WAIT_MILLISECONDS)
    const { prompts } = await runSession({
      replies: [waitCall, waitCall, noteToolCall, noteToolCall, 'Done.']
    })

    expect(prompts).toHaveLength(5)
    expect(prompts.map(countReminders)).toEqual([0, 0, 0, 0, 0])
  })
})

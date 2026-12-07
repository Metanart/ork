import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { noteTool, noteToolCall } from '../../../test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '../../../test/fixtures/scripted-model.js'
import { HANDOVER_FILE_NAME } from '../handover-file.js'

import { createHandoverReminderProcessor } from './handover-reminder-processor.js'

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(HANDOVER_FILE_NAME).length - 1
}

async function runSession(
  replies: readonly TScriptedReply[],
  reminderStepNumber: number
): Promise<string[]> {
  const receivedPrompts: string[] = []
  const agent = new Agent({
    id: 'developer-agent',
    name: 'Developer',
    instructions: 'Do the task.',
    model: createScriptedModel(replies, receivedPrompts),
    tools: { noteTool },
    inputProcessors: [createHandoverReminderProcessor({ reminderStepNumber })],
    defaultOptions: { maxSteps: 10 }
  })
  await agent.generate('Write a sum function.')
  return receivedPrompts
}

describe('createHandoverReminderProcessor', () => {
  it('sends no reminder before the reminder step', async () => {
    const prompts = await runSession([noteToolCall, noteToolCall, noteToolCall, 'Done.'], 2)

    expect(countReminders(prompts[0])).toBe(0)
    expect(countReminders(prompts[1])).toBe(0)
  })

  it('sends the reminder to the model at the reminder step', async () => {
    const prompts = await runSession([noteToolCall, noteToolCall, noteToolCall, 'Done.'], 2)

    expect(countReminders(prompts[2])).toBe(1)
  })

  it('keeps one reminder in the steps after the reminder step', async () => {
    const prompts = await runSession(
      [noteToolCall, noteToolCall, noteToolCall, noteToolCall, 'Done.'],
      2
    )

    expect(prompts).toHaveLength(5)
    expect(countReminders(prompts[4])).toBe(1)
  })

  it('sends no reminder to a session that ends before the reminder step', async () => {
    const prompts = await runSession([noteToolCall, 'Done.'], 2)

    expect(prompts).toHaveLength(2)
    expect(countReminders(prompts[1])).toBe(0)
  })
})

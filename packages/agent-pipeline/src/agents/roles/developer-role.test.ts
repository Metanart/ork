import { describe, expect, it } from 'vitest'

import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'

import type { TDeveloperAgentLimits } from '../agent-definition.types.js'

import { buildDeveloperAgent } from './developer-role.js'

const REMINDER = 'You are close to the limit of this session'
const SPECIALTY_INSTRUCTIONS = 'You are the logic developer.'

const LIMITS: TDeveloperAgentLimits = {
  maxSteps: 10,
  handoverReserveSteps: 1,
  maxTokenCount: 10_000,
  handoverReserveTokenCount: 1_000
}

function createDeveloperAgent(
  limits: Partial<TDeveloperAgentLimits>,
  replies: readonly TScriptedReply[],
  prompts: string[]
) {
  return buildDeveloperAgent({
    id: 'logic-developer-agent',
    name: 'Logic developer',
    description: 'Writes logic.',
    model: createScriptedModel(replies, prompts),
    specialtyInstructions: SPECIALTY_INSTRUCTIONS,
    limits: { ...LIMITS, ...limits }
  })
}

async function runSession(
  limits: Partial<TDeveloperAgentLimits>,
  replies: readonly TScriptedReply[]
) {
  const prompts: string[] = []
  const agent = createDeveloperAgent(limits, replies, prompts)
  const response = await agent.generate('Write a sum function.', {
    toolsets: { test: { noteTool } }
  })
  return { prompts, tripwire: response.tripwire }
}

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(REMINDER).length - 1
}

describe('buildDeveloperAgent', () => {
  it('puts the specialty instructions into the instructions of the developer', async () => {
    const agent = createDeveloperAgent({}, ['Done.'], [])

    const instructions = await agent.getInstructions()

    expect(instructions).toMatch(/^You are a developer in a pipeline of two agents\./)
    expect(instructions).toContain(SPECIALTY_INSTRUCTIONS)
  })

  it('lets the developer change the workspace', async () => {
    const agent = createDeveloperAgent({}, ['Done.'], [])

    const workspace = await agent.getWorkspace()

    expect(workspace?.id).toBe('developer-workspace')
  })

  it('stops the session after the steps of its limits', async () => {
    const { prompts } = await runSession({ maxSteps: 3 }, [noteToolCall])

    expect(prompts).toHaveLength(3)
  })

  it('reminds of the handover the reserved steps before the step limit', async () => {
    const { prompts } = await runSession({ maxSteps: 4, handoverReserveSteps: 2 }, [noteToolCall])

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('reminds of the handover the reserved tokens before the token limit', async () => {
    const { prompts } = await runSession({ maxTokenCount: 1_000, handoverReserveTokenCount: 940 }, [
      noteToolCall
    ])

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('stops the session at the token limit', async () => {
    const { prompts, tripwire } = await runSession(
      { maxTokenCount: 60, handoverReserveTokenCount: 30 },
      [noteToolCall]
    )

    expect(prompts).toHaveLength(2)
    expect(tripwire?.processorId).toBe('handover-reminder')
  })
})

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequestContext } from '@mastra/core/request-context'

import { CONTRACT_FILES, formatContractTemplate } from '@/contracts'
import { setProjectRules } from '@/rules'
import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import {
  createScriptedModel,
  HANGING_REPLY,
  type TScriptedReply
} from '@/test/fixtures/scripted-model.js'
import { stubSessionTimeout } from '@/test/fixtures/session-timeout.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'
import { createWaitToolCall, waitTool } from '@/test/fixtures/wait-tool.js'

import type { TAgentLimits } from '../agent-definition.types.js'

import { buildDeveloperAgent } from './developer-role.js'

const REMINDER = 'You are close to the limit of this session'
const SPECIALTY_INSTRUCTIONS = 'You are the logic developer.'

const LIMITS: TAgentLimits = {
  maxSteps: 10,
  reminderReserveSteps: 1,
  maxTokenCount: 10_000,
  reminderReserveTokenCount: 1_000,
  maxOutputTokenCount: 4_000,
  maxDurationMilliseconds: 60_000,
  reminderReserveMilliseconds: 1_000
}

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  await session.remove()
})

function createDeveloperAgent(
  limits: Partial<TAgentLimits>,
  replies: readonly TScriptedReply[],
  prompts: string[]
) {
  return buildDeveloperAgent({
    id: 'logic-developer-agent',
    name: 'Logic developer',
    description: 'Writes logic.',
    model: createScriptedModel(replies, prompts),
    specialtyInstructions: SPECIALTY_INSTRUCTIONS,
    effort: 'medium',
    limits: { ...LIMITS, ...limits }
  })
}

async function runSession(limits: Partial<TAgentLimits>, replies: readonly TScriptedReply[]) {
  const prompts: string[] = []
  const agent = createDeveloperAgent(limits, replies, prompts)
  const response = await agent.generate('Write a sum function.', {
    toolsets: { test: { noteTool, waitTool } },
    requestContext: session.requestContext
  })
  return { prompts, tripwire: response.tripwire }
}

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(REMINDER).length - 1
}

describe('buildDeveloperAgent', () => {
  it('puts the project rules of the request into the instructions of the developer', async () => {
    const requestContext = new RequestContext()
    setProjectRules(requestContext, [
      { filePath: 'ts-general-rules.md', paths: [], text: '# TypeScript General Rules' }
    ])

    const instructions = await createDeveloperAgent({}, ['Done.'], []).getInstructions({
      requestContext
    })

    expect(instructions).toContain(`Rules of the project:\n\n# TypeScript General Rules`)
  })

  it('puts the specialty instructions into the instructions of the developer', async () => {
    const agent = createDeveloperAgent({}, ['Done.'], [])

    const instructions = await agent.getInstructions()

    expect(instructions).toMatch(/^You are a developer in a pipeline of two agents\./)
    expect(instructions).toContain(SPECIALTY_INSTRUCTIONS)
  })

  it.each(['report', 'handover'] as const)(
    'gives the developer the template and the size limit of the %s',
    async (kind) => {
      const agent = createDeveloperAgent({}, ['Done.'], [])

      const instructions = await agent.getInstructions()

      expect(instructions).toContain(formatContractTemplate(kind))
      expect(instructions).toContain(
        `at most ${String(CONTRACT_FILES[kind].maxCharacterCount)} characters`
      )
    }
  )

  it('lets the developer write the work and the files of its session', async () => {
    const agent = createDeveloperAgent({}, ['Done.'], [])
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await workspace?.filesystem?.writeFile('/work/sum.ts', 'export const sum = 1')
    await workspace?.filesystem?.writeFile('/session/handover.md', 'Next: tests.')

    const work = await readFile(join(session.directories.workDirectory, 'sum.ts'), 'utf8')
    const handover = await readFile(
      join(session.directories.sessionDirectory, 'handover.md'),
      'utf8'
    )
    expect(work).toBe('export const sum = 1')
    expect(handover).toBe('Next: tests.')
  })

  it('asks the model for the effort of the developer in every step', async () => {
    const providerOptions: unknown[] = []
    const agent = buildDeveloperAgent({
      id: 'logic-developer-agent',
      name: 'Logic developer',
      description: 'Writes logic.',
      model: createScriptedModel([noteToolCall, 'Done.'], [], providerOptions),
      specialtyInstructions: SPECIALTY_INSTRUCTIONS,
      effort: 'xhigh',
      limits: LIMITS
    })

    await agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    const effortRequest = expect.objectContaining({
      anthropic: expect.objectContaining({ effort: 'xhigh' })
    })
    expect(providerOptions).toEqual([effortRequest, effortRequest])
  })

  it('asks the model to cache the prompt in every step', async () => {
    const providerOptions: unknown[] = []
    const agent = buildDeveloperAgent({
      id: 'logic-developer-agent',
      name: 'Logic developer',
      description: 'Writes logic.',
      model: createScriptedModel([noteToolCall, 'Done.'], [], providerOptions),
      specialtyInstructions: SPECIALTY_INSTRUCTIONS,
      effort: 'medium',
      limits: LIMITS
    })

    await agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    const cacheRequest = expect.objectContaining({
      anthropic: expect.objectContaining({ cacheControl: { type: 'ephemeral' } })
    })
    expect(providerOptions).toEqual([cacheRequest, cacheRequest])
  })

  it('limits the output of the model in every step', async () => {
    const maxOutputTokens: (number | undefined)[] = []
    const agent = buildDeveloperAgent({
      id: 'logic-developer-agent',
      name: 'Logic developer',
      description: 'Writes logic.',
      model: createScriptedModel([noteToolCall, 'Done.'], [], [], maxOutputTokens),
      specialtyInstructions: SPECIALTY_INSTRUCTIONS,
      effort: 'medium',
      limits: { ...LIMITS, maxOutputTokenCount: 2_000 }
    })

    await agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(maxOutputTokens).toEqual([2_000, 2_000])
  })

  it('stops the session when its duration limit passes', async () => {
    const timeout = stubSessionTimeout()
    const prompts: string[] = []
    const agent = createDeveloperAgent({ maxDurationMilliseconds: 5_000 }, [HANGING_REPLY], prompts)

    const generation = agent.generate('Write a sum function.', {
      requestContext: session.requestContext
    })
    await vi.waitFor(() => {
      expect(prompts).toHaveLength(1)
    })
    timeout.expire()
    const response = await generation

    expect(response.finishReason).toBe('aborted')
    expect(new Set(timeout.requestedDurations)).toEqual(new Set([5_000]))
  })

  it('stops the session after the steps of its limits', async () => {
    const { prompts } = await runSession({ maxSteps: 3 }, [noteToolCall])

    expect(prompts).toHaveLength(3)
  })

  it('reminds of the handover the reserved steps before the step limit', async () => {
    const { prompts } = await runSession({ maxSteps: 4, reminderReserveSteps: 2 }, [noteToolCall])

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('reminds of the handover the reserved tokens before the token limit', async () => {
    const { prompts } = await runSession({ maxTokenCount: 1_000, reminderReserveTokenCount: 940 }, [
      noteToolCall
    ])

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('reminds of the handover the reserved time before the duration limit', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    const { prompts } = await runSession(
      { maxDurationMilliseconds: 10 * 60_000, reminderReserveMilliseconds: 8 * 60_000 },
      [createWaitToolCall(60_000)]
    )

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('stops the session at the token limit', async () => {
    const { prompts, tripwire } = await runSession(
      { maxTokenCount: 60, reminderReserveTokenCount: 30 },
      [noteToolCall]
    )

    expect(prompts).toHaveLength(2)
    expect(tripwire?.processorId).toBe('token-limit')
  })
})

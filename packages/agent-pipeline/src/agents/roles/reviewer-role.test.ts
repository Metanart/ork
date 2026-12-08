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

import { buildReviewerAgent } from './reviewer-role.js'

const SPECIALTY_INSTRUCTIONS = 'You are the logic reviewer.'
const REMINDER = 'You are close to the limit of this session'

const LIMITS: TAgentLimits = {
  maxSteps: 10,
  reminderReserveSteps: 1,
  maxTokenCount: 10_000,
  reminderReserveTokenCount: 1_000,
  maxOutputTokenCount: 4_000,
  maxDurationMilliseconds: 60_000,
  reminderReserveMilliseconds: 1_000
}

function countReminders(prompt: string | undefined): number {
  return (prompt ?? '').split(REMINDER).length - 1
}

async function runReview(
  limits: Partial<TAgentLimits>,
  replies: readonly TScriptedReply[] = [noteToolCall]
): Promise<string[]> {
  const prompts: string[] = []
  const agent = createReviewerAgent({ ...LIMITS, ...limits }, replies, prompts)
  await agent.generate('Review the work.', {
    toolsets: { test: { noteTool, waitTool } },
    requestContext: session.requestContext
  })
  return prompts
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

function createReviewerAgent(
  limits: TAgentLimits,
  replies: readonly TScriptedReply[],
  prompts: string[]
) {
  return buildReviewerAgent({
    id: 'logic-reviewer-agent',
    name: 'Logic reviewer',
    description: 'Reviews logic.',
    model: createScriptedModel(replies, prompts),
    specialtyInstructions: SPECIALTY_INSTRUCTIONS,
    effort: 'medium',
    limits
  })
}

describe('buildReviewerAgent', () => {
  it('puts the project rules of the request into the instructions of the reviewer', async () => {
    const requestContext = new RequestContext()
    setProjectRules(requestContext, [
      { filePath: 'ts-general-rules.md', paths: [], text: '# TypeScript General Rules' }
    ])

    const instructions = await createReviewerAgent(LIMITS, ['Done.'], []).getInstructions({
      requestContext
    })

    expect(instructions).toContain(`Rules of the project:\n\n# TypeScript General Rules`)
  })

  it('puts the specialty instructions into the instructions of the reviewer', async () => {
    const agent = createReviewerAgent(
      {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      },
      ['Done.'],
      []
    )

    const instructions = await agent.getInstructions()

    expect(instructions).toMatch(/^You are a reviewer in a pipeline of two agents\./)
    expect(instructions).toContain(SPECIALTY_INSTRUCTIONS)
  })

  it('gives the reviewer the template and the size limit of the review', async () => {
    const agent = createReviewerAgent(
      {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      },
      ['Done.'],
      []
    )

    const instructions = await agent.getInstructions()

    expect(instructions).toContain(formatContractTemplate('review'))
    expect(instructions).toContain(
      `at most ${String(CONTRACT_FILES.review.maxCharacterCount)} characters`
    )
  })

  it('lets the reviewer write the files of its session', async () => {
    const agent = createReviewerAgent(
      {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      },
      ['Done.'],
      []
    )
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await workspace?.filesystem?.writeFile('/session/review.md', 'Approve.')

    const review = await readFile(join(session.directories.sessionDirectory, 'review.md'), 'utf8')
    expect(review).toBe('Approve.')
  })

  it('does not let the reviewer change the work', async () => {
    const agent = createReviewerAgent(
      {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      },
      ['Done.'],
      []
    )
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await expect(
      workspace?.filesystem?.writeFile('/work/sum.ts', 'Changed.')
    ).rejects.toMatchObject({ code: 'EACCES' })
  })

  it('asks the model for the effort of the reviewer in every step', async () => {
    const providerOptions: unknown[] = []
    const agent = buildReviewerAgent({
      id: 'logic-reviewer-agent',
      name: 'Logic reviewer',
      description: 'Reviews logic.',
      model: createScriptedModel([noteToolCall, 'Done.'], [], providerOptions),
      specialtyInstructions: SPECIALTY_INSTRUCTIONS,
      effort: 'low',
      limits: {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      }
    })

    await agent.generate('Review the work.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    const effortRequest = expect.objectContaining({
      anthropic: expect.objectContaining({ effort: 'low' })
    })
    expect(providerOptions).toEqual([effortRequest, effortRequest])
  })

  it('asks the model to cache the prompt in every step', async () => {
    const providerOptions: unknown[] = []
    const agent = buildReviewerAgent({
      id: 'logic-reviewer-agent',
      name: 'Logic reviewer',
      description: 'Reviews logic.',
      model: createScriptedModel([noteToolCall, 'Done.'], [], providerOptions),
      specialtyInstructions: SPECIALTY_INSTRUCTIONS,
      effort: 'medium',
      limits: {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      }
    })

    await agent.generate('Review the work.', {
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
    const agent = buildReviewerAgent({
      id: 'logic-reviewer-agent',
      name: 'Logic reviewer',
      description: 'Reviews logic.',
      model: createScriptedModel([noteToolCall, 'Done.'], [], [], maxOutputTokens),
      specialtyInstructions: SPECIALTY_INSTRUCTIONS,
      effort: 'medium',
      limits: { ...LIMITS, maxOutputTokenCount: 2_000 }
    })

    await agent.generate('Review the work.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(maxOutputTokens).toEqual([2_000, 2_000])
  })

  it('stops the review when its duration limit passes', async () => {
    const timeout = stubSessionTimeout()
    const prompts: string[] = []
    const agent = createReviewerAgent(
      {
        maxSteps: 5,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 5_000,
        reminderReserveMilliseconds: 1_000
      },
      [HANGING_REPLY],
      prompts
    )

    const generation = agent.generate('Review the work.', {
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

  it('reminds to write the review the reserved steps before the step limit', async () => {
    const prompts = await runReview({ maxSteps: 4, reminderReserveSteps: 2 })

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('reminds to write the review the reserved tokens before the token limit', async () => {
    const prompts = await runReview({ maxTokenCount: 1_000, reminderReserveTokenCount: 940 })

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('reminds to write the review the reserved time before the duration limit', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    const prompts = await runReview(
      { maxDurationMilliseconds: 10 * 60_000, reminderReserveMilliseconds: 8 * 60_000 },
      [createWaitToolCall(60_000)]
    )

    expect(countReminders(prompts[1])).toBe(0)
    expect(countReminders(prompts[2])).toBe(1)
  })

  it('names the file of the review in the reminder', async () => {
    const prompts = await runReview({ maxSteps: 2, reminderReserveSteps: 1 })

    expect(prompts[1]).toContain(`/session/${CONTRACT_FILES.review.fileName}`)
  })

  it('stops the review after the steps of its limits', async () => {
    const prompts: string[] = []
    const agent = createReviewerAgent(
      {
        maxSteps: 2,
        reminderReserveSteps: 1,
        maxTokenCount: 10_000,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      },
      [noteToolCall],
      prompts
    )

    await agent.generate('Review the work.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(prompts).toHaveLength(2)
  })

  it('stops the review at the token limit', async () => {
    const prompts: string[] = []
    const agent = createReviewerAgent(
      {
        maxSteps: 10,
        reminderReserveSteps: 1,
        maxTokenCount: 60,
        reminderReserveTokenCount: 30,
        maxOutputTokenCount: 4_000,
        maxDurationMilliseconds: 60_000,
        reminderReserveMilliseconds: 1_000
      },
      [noteToolCall],
      prompts
    )

    const response = await agent.generate('Review the work.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(prompts).toHaveLength(2)
    expect(response.tripwire?.processorId).toBe('token-limit')
  })
})

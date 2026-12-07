import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { CONTRACT_FILES, formatContractTemplate } from '@/contracts'
import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'

import type { TReviewerAgentLimits } from '../agent-definition.types.js'

import { buildReviewerAgent } from './reviewer-role.js'

const SPECIALTY_INSTRUCTIONS = 'You are the logic reviewer.'

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  await session.remove()
})

function createReviewerAgent(
  limits: TReviewerAgentLimits,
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
  it('puts the specialty instructions into the instructions of the reviewer', async () => {
    const agent = createReviewerAgent({ maxSteps: 5, maxTokenCount: 10_000 }, ['Done.'], [])

    const instructions = await agent.getInstructions()

    expect(instructions).toMatch(/^You are a reviewer in a pipeline of two agents\./)
    expect(instructions).toContain(SPECIALTY_INSTRUCTIONS)
  })

  it('gives the reviewer the template and the size limit of the review', async () => {
    const agent = createReviewerAgent({ maxSteps: 5, maxTokenCount: 10_000 }, ['Done.'], [])

    const instructions = await agent.getInstructions()

    expect(instructions).toContain(formatContractTemplate('review'))
    expect(instructions).toContain(
      `at most ${String(CONTRACT_FILES.review.maxCharacterCount)} characters`
    )
  })

  it('lets the reviewer write the files of its session', async () => {
    const agent = createReviewerAgent({ maxSteps: 5, maxTokenCount: 10_000 }, ['Done.'], [])
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await workspace?.filesystem?.writeFile('/session/review.md', 'Approve.')

    const review = await readFile(join(session.directories.sessionDirectory, 'review.md'), 'utf8')
    expect(review).toBe('Approve.')
  })

  it('does not let the reviewer change the work', async () => {
    const agent = createReviewerAgent({ maxSteps: 5, maxTokenCount: 10_000 }, ['Done.'], [])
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
      limits: { maxSteps: 5, maxTokenCount: 10_000 }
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

  it('stops the review after the steps of its limits', async () => {
    const prompts: string[] = []
    const agent = createReviewerAgent(
      { maxSteps: 2, maxTokenCount: 10_000 },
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
    const agent = createReviewerAgent({ maxSteps: 10, maxTokenCount: 60 }, [noteToolCall], prompts)

    const response = await agent.generate('Review the work.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(prompts).toHaveLength(2)
    expect(response.tripwire?.processorId).toBe('token-limit')
  })
})

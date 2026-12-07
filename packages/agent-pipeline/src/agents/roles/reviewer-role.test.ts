import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'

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
  maxSteps: number,
  replies: readonly TScriptedReply[],
  prompts: string[]
) {
  return buildReviewerAgent({
    id: 'logic-reviewer-agent',
    name: 'Logic reviewer',
    description: 'Reviews logic.',
    model: createScriptedModel(replies, prompts),
    specialtyInstructions: SPECIALTY_INSTRUCTIONS,
    limits: { maxSteps }
  })
}

describe('buildReviewerAgent', () => {
  it('puts the specialty instructions into the instructions of the reviewer', async () => {
    const agent = createReviewerAgent(5, ['Done.'], [])

    const instructions = await agent.getInstructions()

    expect(instructions).toMatch(/^You are a reviewer in a pipeline of two agents\./)
    expect(instructions).toContain(SPECIALTY_INSTRUCTIONS)
  })

  it('lets the reviewer write the files of its session', async () => {
    const agent = createReviewerAgent(5, ['Done.'], [])
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await workspace?.filesystem?.writeFile('/session/review.md', 'Approve.')

    const review = await readFile(join(session.directories.sessionDirectory, 'review.md'), 'utf8')
    expect(review).toBe('Approve.')
  })

  it('does not let the reviewer change the work', async () => {
    const agent = createReviewerAgent(5, ['Done.'], [])
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await expect(
      workspace?.filesystem?.writeFile('/work/sum.ts', 'Changed.')
    ).rejects.toMatchObject({ code: 'EACCES' })
  })

  it('stops the review after the steps of its limits', async () => {
    const prompts: string[] = []
    const agent = createReviewerAgent(2, [noteToolCall], prompts)

    await agent.generate('Review the work.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(prompts).toHaveLength(2)
  })
})

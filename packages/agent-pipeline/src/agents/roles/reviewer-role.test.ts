import { describe, expect, it } from 'vitest'

import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'

import { buildReviewerAgent } from './reviewer-role.js'

const SPECIALTY_INSTRUCTIONS = 'You are the logic reviewer.'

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

  it('lets the reviewer only read the workspace', async () => {
    const agent = createReviewerAgent(5, ['Done.'], [])

    const workspace = await agent.getWorkspace()

    expect(workspace?.id).toBe('reviewer-workspace')
  })

  it('stops the review after the steps of its limits', async () => {
    const prompts: string[] = []
    const agent = createReviewerAgent(2, [noteToolCall], prompts)

    await agent.generate('Review the work.', { toolsets: { test: { noteTool } } })

    expect(prompts).toHaveLength(2)
  })
})

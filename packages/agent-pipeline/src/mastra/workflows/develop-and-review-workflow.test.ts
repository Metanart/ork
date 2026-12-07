import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'

import { createDevelopAndReviewWorkflow } from './develop-and-review-workflow.js'

interface IReview {
  verdict: 'approve' | 'request-changes'
  findings: string[]
}

const approval: IReview = { verdict: 'approve', findings: [] }
const missingTestFinding = 'sum.ts has no test for negative numbers'
const changeRequest: IReview = { verdict: 'request-changes', findings: [missingTestFinding] }

function createModel(
  responses: readonly string[],
  receivedPrompts: string[] = []
): MastraModelConfig {
  let callCount = 0
  return {
    specificationVersion: 'v2',
    provider: 'fake-provider',
    modelId: 'fake-model',
    supportedUrls: {},
    doGenerate: async ({ prompt }) => {
      receivedPrompts.push(JSON.stringify(prompt))
      const response = responses[Math.min(callCount, responses.length - 1)] ?? ''
      callCount += 1
      return {
        content: [{ type: 'text', text: response }],
        finishReason: 'stop',
        usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
        warnings: []
      }
    },
    doStream: async () => {
      throw new Error('The fake model does not stream')
    }
  }
}

function createDeveloperAgent(receivedPrompts: string[]): Agent {
  return new Agent({
    id: 'developer-agent',
    name: 'Developer',
    instructions: 'Do the task.',
    model: createModel(['Wrote sum.ts.'], receivedPrompts)
  })
}

function createReviewerAgent(reviews: readonly IReview[]): Agent {
  return new Agent({
    id: 'reviewer-agent',
    name: 'Reviewer',
    instructions: 'Review the work.',
    model: createModel(reviews.map((review) => JSON.stringify(review)))
  })
}

async function runWorkflow(
  reviews: readonly IReview[],
  maxReviewRounds: number
): Promise<{ status: string; output: unknown; developerPrompts: string[] }> {
  const developerPrompts: string[] = []
  const workflow = createDevelopAndReviewWorkflow({
    developerAgent: createDeveloperAgent(developerPrompts),
    reviewerAgent: createReviewerAgent(reviews),
    maxReviewRounds
  })
  const run = await workflow.createRun()
  const result = await run.start({ inputData: { task: 'Write a sum function.' } })
  return {
    status: result.status,
    output: result.status === 'success' ? result.result : undefined,
    developerPrompts
  }
}

describe('createDevelopAndReviewWorkflow', () => {
  it('finishes after one round when the reviewer approves', async () => {
    const { status, output, developerPrompts } = await runWorkflow([approval], 2)

    expect(status).toBe('success')
    expect(output).toEqual({
      task: 'Write a sum function.',
      round: 1,
      developerReport: 'Wrote sum.ts.',
      review: approval
    })
    expect(developerPrompts).toHaveLength(1)
  })

  it('gives the task to the developer', async () => {
    const { developerPrompts } = await runWorkflow([approval], 2)

    expect(developerPrompts[0]).toContain('Write a sum function.')
  })

  it('runs another round when the reviewer requests changes', async () => {
    const { output, developerPrompts } = await runWorkflow([changeRequest, approval], 2)

    expect(output).toMatchObject({ round: 2, review: approval })
    expect(developerPrompts).toHaveLength(2)
  })

  it('gives the findings of the reviewer to the developer in the next round', async () => {
    const { developerPrompts } = await runWorkflow([changeRequest, approval], 2)

    expect(developerPrompts[0]).not.toContain(missingTestFinding)
    expect(developerPrompts[1]).toContain(missingTestFinding)
  })

  it('stops at the limit of review rounds when the reviewer keeps requesting changes', async () => {
    const { status, output, developerPrompts } = await runWorkflow(
      [changeRequest, changeRequest, changeRequest],
      2
    )

    expect(status).toBe('success')
    expect(output).toMatchObject({ round: 2, review: changeRequest })
    expect(developerPrompts).toHaveLength(2)
  })
})

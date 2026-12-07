import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'
import type { MastraModelConfig } from '@mastra/core/llm'

import { createDevelopAndReviewWorkflow } from './develop-and-review-workflow.js'

type TSpecialty = 'logic' | 'ui' | 'database'

interface IReview {
  verdict: 'approve' | 'request-changes'
  findings: string[]
}

interface IWorkflowRun {
  status: string
  output: unknown
  developerPromptsBySpecialty: Record<TSpecialty, string[]>
  reviewerPromptsBySpecialty: Record<TSpecialty, string[]>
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

function createDeveloperAgent(specialty: TSpecialty, receivedPrompts: string[]): Agent {
  return new Agent({
    id: `${specialty}-developer-agent`,
    name: `${specialty} developer`,
    instructions: 'Do the task.',
    model: createModel(['Wrote sum.ts.'], receivedPrompts)
  })
}

function createReviewerAgent(
  specialty: TSpecialty,
  reviews: readonly IReview[],
  receivedPrompts: string[]
): Agent {
  return new Agent({
    id: `${specialty}-reviewer-agent`,
    name: `${specialty} reviewer`,
    instructions: 'Review the work.',
    model: createModel(
      reviews.map((review) => JSON.stringify(review)),
      receivedPrompts
    )
  })
}

async function runWorkflow(
  reviews: readonly IReview[],
  maxReviewRounds: number,
  specialty: TSpecialty = 'logic'
): Promise<IWorkflowRun> {
  const developerPromptsBySpecialty: Record<TSpecialty, string[]> = {
    logic: [],
    ui: [],
    database: []
  }
  const reviewerPromptsBySpecialty: Record<TSpecialty, string[]> = {
    logic: [],
    ui: [],
    database: []
  }
  const workflow = createDevelopAndReviewWorkflow({
    developerAgentsBySpecialty: {
      logic: createDeveloperAgent('logic', developerPromptsBySpecialty.logic),
      ui: createDeveloperAgent('ui', developerPromptsBySpecialty.ui),
      database: createDeveloperAgent('database', developerPromptsBySpecialty.database)
    },
    reviewerAgentsBySpecialty: {
      logic: createReviewerAgent('logic', reviews, reviewerPromptsBySpecialty.logic),
      ui: createReviewerAgent('ui', reviews, reviewerPromptsBySpecialty.ui),
      database: createReviewerAgent('database', reviews, reviewerPromptsBySpecialty.database)
    },
    maxReviewRounds
  })
  const run = await workflow.createRun()
  const result = await run.start({
    inputData: { task: 'Write a sum function.', specialty }
  })
  return {
    status: result.status,
    output: result.status === 'success' ? result.result : undefined,
    developerPromptsBySpecialty,
    reviewerPromptsBySpecialty
  }
}

describe('createDevelopAndReviewWorkflow', () => {
  it('finishes after one round when the reviewer approves', async () => {
    const { status, output, developerPromptsBySpecialty } = await runWorkflow([approval], 2)

    expect(status).toBe('success')
    expect(output).toEqual({
      task: 'Write a sum function.',
      specialty: 'logic',
      round: 1,
      developerReport: 'Wrote sum.ts.',
      review: approval
    })
    expect(developerPromptsBySpecialty.logic).toHaveLength(1)
  })

  it('gives the task to the developer', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow([approval], 2)

    expect(developerPromptsBySpecialty.logic[0]).toContain('Write a sum function.')
  })

  it.each([
    { specialty: 'logic', idleSpecialties: ['ui', 'database'] },
    { specialty: 'ui', idleSpecialties: ['logic', 'database'] },
    { specialty: 'database', idleSpecialties: ['logic', 'ui'] }
  ] as const)(
    'gives the task only to the developer and the reviewer of the $specialty specialty when the input names it',
    async ({ specialty, idleSpecialties }) => {
      const { output, developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow(
        [approval],
        2,
        specialty
      )

      expect(output).toMatchObject({ specialty })
      expect(developerPromptsBySpecialty[specialty]).toHaveLength(1)
      expect(reviewerPromptsBySpecialty[specialty]).toHaveLength(1)
      for (const idleSpecialty of idleSpecialties) {
        expect(developerPromptsBySpecialty[idleSpecialty]).toHaveLength(0)
        expect(reviewerPromptsBySpecialty[idleSpecialty]).toHaveLength(0)
      }
    }
  )

  it('runs another round when the reviewer requests changes', async () => {
    const { output, developerPromptsBySpecialty } = await runWorkflow([changeRequest, approval], 2)

    expect(output).toMatchObject({ round: 2, review: approval })
    expect(developerPromptsBySpecialty.logic).toHaveLength(2)
  })

  it('gives the next round to the developer and the reviewer of the same specialty', async () => {
    const { developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow(
      [changeRequest, approval],
      2,
      'database'
    )

    expect(developerPromptsBySpecialty.database).toHaveLength(2)
    expect(reviewerPromptsBySpecialty.database).toHaveLength(2)
    expect(developerPromptsBySpecialty.logic).toHaveLength(0)
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
    expect(developerPromptsBySpecialty.ui).toHaveLength(0)
    expect(reviewerPromptsBySpecialty.ui).toHaveLength(0)
  })

  it('gives the report of the developer to the reviewer', async () => {
    const { reviewerPromptsBySpecialty } = await runWorkflow([approval], 2, 'ui')

    expect(reviewerPromptsBySpecialty.ui[0]).toContain('Wrote sum.ts.')
  })

  it('gives the findings of the reviewer to the developer in the next round', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow([changeRequest, approval], 2)

    expect(developerPromptsBySpecialty.logic[0]).not.toContain(missingTestFinding)
    expect(developerPromptsBySpecialty.logic[1]).toContain(missingTestFinding)
  })

  it('stops at the limit of review rounds when the reviewer keeps requesting changes', async () => {
    const { status, output, developerPromptsBySpecialty } = await runWorkflow(
      [changeRequest, changeRequest, changeRequest],
      2
    )

    expect(status).toBe('success')
    expect(output).toMatchObject({ round: 2, review: changeRequest })
    expect(developerPromptsBySpecialty.logic).toHaveLength(2)
  })
})

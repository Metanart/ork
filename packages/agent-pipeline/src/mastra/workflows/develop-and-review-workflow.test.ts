import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { noteTool, noteToolCall } from '../../../test/fixtures/note-tool.js'
import { createScriptedModel, type TScriptedReply } from '../../../test/fixtures/scripted-model.js'
import { HANDOVER_FILE_NAME } from '../handover-file.js'
import { createHandoverReminderProcessor } from '../processors/handover-reminder-processor.js'

import { createDevelopAndReviewWorkflow } from './develop-and-review-workflow.js'

type TSpecialty = 'logic' | 'ui' | 'database'

interface IReview {
  verdict: 'approve' | 'request-changes'
  findings: string[]
}

interface IWorkflowRunOptions {
  readonly reviews: readonly IReview[]
  readonly developerReplies?: readonly TScriptedReply[]
  readonly specialty?: TSpecialty
  readonly maxDeveloperSessions?: number
  readonly maxTokenCount?: number
}

interface IWorkflowRun {
  status: string
  output: unknown
  error: unknown
  developerPromptsBySpecialty: Record<TSpecialty, string[]>
  reviewerPromptsBySpecialty: Record<TSpecialty, string[]>
}

const approval: IReview = { verdict: 'approve', findings: [] }
const missingTestFinding = 'sum.ts has no test for negative numbers'
const changeRequest: IReview = { verdict: 'request-changes', findings: [missingTestFinding] }
const doneReply = JSON.stringify({ status: 'done', report: 'Wrote sum.ts.' })
const handoverReply = JSON.stringify({ status: 'handover', report: 'Wrote half of sum.ts.' })

function createDeveloperAgent(
  specialty: TSpecialty,
  replies: readonly TScriptedReply[],
  receivedPrompts: string[],
  maxTokenCount: number
): Agent {
  return new Agent({
    id: `${specialty}-developer-agent`,
    name: `${specialty} developer`,
    instructions: 'Do the task.',
    model: createScriptedModel(replies, receivedPrompts),
    tools: { noteTool },
    inputProcessors: [
      createHandoverReminderProcessor({
        reminderStepNumber: 9,
        reminderTokenCount: 10_000,
        maxTokenCount
      })
    ],
    defaultOptions: { maxSteps: 2 }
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
    model: createScriptedModel(
      reviews.map((review) => JSON.stringify(review)),
      receivedPrompts
    )
  })
}

async function runWorkflow({
  reviews,
  developerReplies = [doneReply],
  specialty = 'logic',
  maxDeveloperSessions = 3,
  maxTokenCount = 10_000
}: IWorkflowRunOptions): Promise<IWorkflowRun> {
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
      logic: createDeveloperAgent(
        'logic',
        developerReplies,
        developerPromptsBySpecialty.logic,
        maxTokenCount
      ),
      ui: createDeveloperAgent(
        'ui',
        developerReplies,
        developerPromptsBySpecialty.ui,
        maxTokenCount
      ),
      database: createDeveloperAgent(
        'database',
        developerReplies,
        developerPromptsBySpecialty.database,
        maxTokenCount
      )
    },
    reviewerAgentsBySpecialty: {
      logic: createReviewerAgent('logic', reviews, reviewerPromptsBySpecialty.logic),
      ui: createReviewerAgent('ui', reviews, reviewerPromptsBySpecialty.ui),
      database: createReviewerAgent('database', reviews, reviewerPromptsBySpecialty.database)
    },
    maxReviewRounds: 2,
    maxDeveloperSessions
  })
  const run = await workflow.createRun()
  const result = await run.start({
    inputData: { task: 'Write a sum function.', specialty }
  })
  return {
    status: result.status,
    output: result.status === 'success' ? result.result : undefined,
    error: result.status === 'failed' ? result.error : undefined,
    developerPromptsBySpecialty,
    reviewerPromptsBySpecialty
  }
}

describe('createDevelopAndReviewWorkflow', () => {
  it('finishes after one round when the reviewer approves', async () => {
    const { status, output, developerPromptsBySpecialty } = await runWorkflow({
      reviews: [approval]
    })

    expect(status).toBe('success')
    expect(output).toEqual({
      task: 'Write a sum function.',
      specialty: 'logic',
      round: 1,
      developerSessionCount: 1,
      developerReport: 'Wrote sum.ts.',
      review: approval
    })
    expect(developerPromptsBySpecialty.logic).toHaveLength(1)
  })

  it('gives the task to the developer', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({ reviews: [approval] })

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
        { reviews: [approval], specialty }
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
    const { output, developerPromptsBySpecialty } = await runWorkflow({
      reviews: [changeRequest, approval]
    })

    expect(output).toMatchObject({ round: 2, review: approval })
    expect(developerPromptsBySpecialty.logic).toHaveLength(2)
  })

  it('gives the next round to the developer and the reviewer of the same specialty', async () => {
    const { developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow({
      reviews: [changeRequest, approval],
      specialty: 'database'
    })

    expect(developerPromptsBySpecialty.database).toHaveLength(2)
    expect(reviewerPromptsBySpecialty.database).toHaveLength(2)
    expect(developerPromptsBySpecialty.logic).toHaveLength(0)
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
    expect(developerPromptsBySpecialty.ui).toHaveLength(0)
    expect(reviewerPromptsBySpecialty.ui).toHaveLength(0)
  })

  it('gives the report of the developer to the reviewer', async () => {
    const { reviewerPromptsBySpecialty } = await runWorkflow({
      reviews: [approval],
      specialty: 'ui'
    })

    expect(reviewerPromptsBySpecialty.ui[0]).toContain('Wrote sum.ts.')
  })

  it('gives the findings of the reviewer to the developer in the next round', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({
      reviews: [changeRequest, approval]
    })

    expect(developerPromptsBySpecialty.logic[0]).not.toContain(missingTestFinding)
    expect(developerPromptsBySpecialty.logic[1]).toContain(missingTestFinding)
  })

  it('stops at the limit of review rounds when the reviewer keeps requesting changes', async () => {
    const { status, output, developerPromptsBySpecialty } = await runWorkflow({
      reviews: [changeRequest, changeRequest, changeRequest]
    })

    expect(status).toBe('success')
    expect(output).toMatchObject({ round: 2, review: changeRequest })
    expect(developerPromptsBySpecialty.logic).toHaveLength(2)
  })

  it('starts another developer session when the developer hands the task over', async () => {
    const { output, developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow({
      reviews: [approval],
      developerReplies: [handoverReply, doneReply]
    })

    expect(output).toMatchObject({
      round: 1,
      developerSessionCount: 2,
      developerReport: 'Wrote sum.ts.'
    })
    expect(developerPromptsBySpecialty.logic).toHaveLength(2)
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(1)
  })

  it('names the handover file only to a session that continues the task', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({
      reviews: [approval],
      developerReplies: [handoverReply, doneReply]
    })

    expect(developerPromptsBySpecialty.logic[0]).not.toContain(HANDOVER_FILE_NAME)
    expect(developerPromptsBySpecialty.logic[1]).toContain(HANDOVER_FILE_NAME)
    expect(developerPromptsBySpecialty.logic[1]).toContain('Write a sum function.')
  })

  it('gives the findings of the reviewer to a session that continues the task', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({
      reviews: [changeRequest, approval],
      developerReplies: [doneReply, handoverReply, doneReply]
    })

    expect(developerPromptsBySpecialty.logic).toHaveLength(3)
    expect(developerPromptsBySpecialty.logic[2]).toContain(missingTestFinding)
    expect(developerPromptsBySpecialty.logic[2]).toContain(HANDOVER_FILE_NAME)
  })

  it('fails with DEVELOPER_SESSION_LIMIT_REACHED when the developer hands the task over in every session', async () => {
    const { status, error, developerPromptsBySpecialty, reviewerPromptsBySpecialty } =
      await runWorkflow({
        reviews: [approval],
        developerReplies: [handoverReply],
        maxDeveloperSessions: 2
      })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_SESSION_LIMIT_REACHED',
      details: { specialty: 'logic', maxDeveloperSessions: 2 }
    })
    expect(developerPromptsBySpecialty.logic).toHaveLength(2)
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with DEVELOPER_RESULT_MISSING when a developer session ends without a result', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      reviews: [approval],
      developerReplies: [noteToolCall]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_RESULT_MISSING',
      details: { specialty: 'logic', developerSessionCount: 1 }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with DEVELOPER_SESSION_STOPPED when a processor stops a developer session', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      reviews: [approval],
      developerReplies: [noteToolCall],
      maxTokenCount: 30
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_SESSION_STOPPED',
      details: { specialty: 'logic', developerSessionCount: 1, processorId: 'handover-reminder' }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })
})

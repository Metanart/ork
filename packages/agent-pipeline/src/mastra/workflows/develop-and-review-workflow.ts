import { z } from 'zod'
import type { Agent } from '@mastra/core/agent'
import { createStep, createWorkflow } from '@mastra/core/workflows'

import { HANDOVER_FILE_NAME } from '../handover-file.js'

import { DevelopAndReviewError } from './develop-and-review-error.js'

const specialtySchema = z.enum(['logic', 'ui', 'database'])

type TSpecialty = z.infer<typeof specialtySchema>

interface IDevelopAndReviewWorkflowOptions {
  readonly developerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly reviewerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly maxReviewRounds: number
  readonly maxDeveloperSessions: number
}

const taskSchema = z.object({ task: z.string(), specialty: specialtySchema })

const developmentSchema = z.object({
  status: z.enum(['done', 'handover']),
  report: z.string()
})

const reviewSchema = z.object({
  verdict: z.enum(['approve', 'request-changes']),
  findings: z.array(z.string())
})

const pendingRoundSchema = z.object({
  task: z.string(),
  specialty: specialtySchema,
  round: z.number(),
  review: reviewSchema.optional()
})

const reviewedRoundSchema = z.object({
  task: z.string(),
  specialty: specialtySchema,
  round: z.number(),
  developerSessionCount: z.number(),
  developerReport: z.string(),
  review: reviewSchema
})

const continuationNote = `An earlier session of this task stopped close to its limit and left ${HANDOVER_FILE_NAME} in the root of the workspace. Read it first and continue from where that session stopped. Delete ${HANDOVER_FILE_NAME} when the task is done.`

function formatDeveloperPrompt(task: string, findings: readonly string[]): string {
  if (findings.length === 0) {
    return `Task:\n${task}`
  }
  const findingList = findings.map((finding) => `- ${finding}`).join('\n')
  return `Task:\n${task}\n\nThe reviewer requested changes to your work in the workspace. Resolve every finding:\n${findingList}`
}

function formatReviewerPrompt(task: string, developerReport: string): string {
  return `Task:\n${task}\n\nReport of the developer:\n${developerReport}\n\nReview the files in the workspace against the task.`
}

export function createDevelopAndReviewWorkflow({
  developerAgentsBySpecialty,
  reviewerAgentsBySpecialty,
  maxReviewRounds,
  maxDeveloperSessions
}: IDevelopAndReviewWorkflowOptions) {
  const roundStep = createStep({
    id: 'develop-and-review-round',
    inputSchema: pendingRoundSchema,
    outputSchema: reviewedRoundSchema,
    execute: async ({ inputData, tracingContext }) => {
      const tracingOptions = tracingContext ? { tracingContext } : {}
      const { task, specialty } = inputData
      const round = inputData.round + 1
      const developerAgent = developerAgentsBySpecialty[specialty]
      const reviewerAgent = reviewerAgentsBySpecialty[specialty]
      const developerPrompt = formatDeveloperPrompt(task, inputData.review?.findings ?? [])

      for (
        let developerSessionCount = 1;
        developerSessionCount <= maxDeveloperSessions;
        developerSessionCount += 1
      ) {
        const session = await developerAgent.generate(
          developerSessionCount === 1
            ? developerPrompt
            : `${developerPrompt}\n\n${continuationNote}`,
          {
            structuredOutput: { schema: developmentSchema, jsonPromptInjection: 'auto' },
            ...tracingOptions
          }
        )
        if (session.tripwire) {
          throw new DevelopAndReviewError('DEVELOPER_SESSION_STOPPED', session.tripwire.reason, {
            specialty,
            round,
            developerSessionCount,
            processorId: session.tripwire.processorId ?? 'unknown'
          })
        }
        const development = developmentSchema.safeParse(session.object)
        if (!development.success) {
          throw new DevelopAndReviewError(
            'DEVELOPER_RESULT_MISSING',
            'A developer session ended without a status and a report',
            { specialty, round, developerSessionCount }
          )
        }
        if (development.data.status === 'handover') {
          continue
        }
        const review = await reviewerAgent.generate(
          formatReviewerPrompt(task, development.data.report),
          {
            structuredOutput: { schema: reviewSchema, jsonPromptInjection: 'auto' },
            ...tracingOptions
          }
        )
        return {
          task,
          specialty,
          round,
          developerSessionCount,
          developerReport: development.data.report,
          review: review.object
        }
      }

      throw new DevelopAndReviewError(
        'DEVELOPER_SESSION_LIMIT_REACHED',
        'The developer handed the task over in every session of the round',
        { specialty, round, maxDeveloperSessions }
      )
    }
  })

  return createWorkflow({
    id: 'develop-and-review',
    inputSchema: taskSchema,
    outputSchema: reviewedRoundSchema
  })
    .map(async ({ inputData }) => ({
      task: inputData.task,
      specialty: inputData.specialty,
      round: 0
    }))
    .dountil(
      roundStep,
      async ({ inputData }) =>
        inputData.review.verdict === 'approve' || inputData.round >= maxReviewRounds
    )
    .commit()
}

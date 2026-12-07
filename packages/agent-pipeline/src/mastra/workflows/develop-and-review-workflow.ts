import { z } from 'zod'
import type { Agent } from '@mastra/core/agent'
import { createStep, createWorkflow } from '@mastra/core/workflows'

const specialtySchema = z.enum(['logic', 'ui', 'database'])

type TSpecialty = z.infer<typeof specialtySchema>

interface IDevelopAndReviewWorkflowOptions {
  readonly developerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly reviewerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly maxReviewRounds: number
}

const taskSchema = z.object({ task: z.string(), specialty: specialtySchema })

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
  developerReport: z.string(),
  review: reviewSchema
})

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
  maxReviewRounds
}: IDevelopAndReviewWorkflowOptions) {
  const roundStep = createStep({
    id: 'develop-and-review-round',
    inputSchema: pendingRoundSchema,
    outputSchema: reviewedRoundSchema,
    execute: async ({ inputData, tracingContext }) => {
      const tracingOptions = tracingContext ? { tracingContext } : {}
      const developerAgent = developerAgentsBySpecialty[inputData.specialty]
      const reviewerAgent = reviewerAgentsBySpecialty[inputData.specialty]
      const development = await developerAgent.generate(
        formatDeveloperPrompt(inputData.task, inputData.review?.findings ?? []),
        tracingOptions
      )
      const review = await reviewerAgent.generate(
        formatReviewerPrompt(inputData.task, development.text),
        {
          structuredOutput: { schema: reviewSchema, jsonPromptInjection: 'auto' },
          ...tracingOptions
        }
      )
      return {
        task: inputData.task,
        specialty: inputData.specialty,
        round: inputData.round + 1,
        developerReport: development.text,
        review: review.object
      }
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

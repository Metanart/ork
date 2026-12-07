import { z } from 'zod'
import { createStep, createWorkflow } from '@mastra/core/workflows'

import { createIssueTaskId, formatIssueTask, type TGithubIssue } from '@/github'
import { AGENT_SPECIALTIES } from '@/shared'

import {
  createDevelopAndReviewSteps,
  type IDevelopAndReviewWorkflowOptions
} from './develop-and-review-workflow.js'

const WORKFLOW_ID = 'develop-issue'

const issueTaskInputSchema = z.object({
  issueNumber: z.number().int().positive(),
  specialty: z.enum(AGENT_SPECIALTIES),
  targetPaths: z.array(z.string().min(1)).min(1)
})

interface IDevelopIssueWorkflowOptions extends IDevelopAndReviewWorkflowOptions {
  readonly readIssue: (issueNumber: number) => Promise<TGithubIssue>
}

export function createDevelopIssueWorkflow({
  readIssue,
  ...developAndReviewOptions
}: IDevelopIssueWorkflowOptions) {
  const { startStep, roundStep, isRoundFinal, finishStep } =
    createDevelopAndReviewSteps(developAndReviewOptions)

  const readIssueStep = createStep({
    id: 'read-issue',
    inputSchema: issueTaskInputSchema,
    outputSchema: startStep.inputSchema,
    execute: async ({ inputData }) => {
      const issue = await readIssue(inputData.issueNumber)
      return {
        taskId: createIssueTaskId(issue.number),
        task: formatIssueTask(issue),
        specialty: inputData.specialty,
        targetPaths: inputData.targetPaths
      }
    }
  })

  return createWorkflow({
    id: WORKFLOW_ID,
    inputSchema: issueTaskInputSchema,
    outputSchema: finishStep.outputSchema
  })
    .then(readIssueStep)
    .then(startStep)
    .dountil(roundStep, isRoundFinal)
    .then(finishStep)
    .commit()
}

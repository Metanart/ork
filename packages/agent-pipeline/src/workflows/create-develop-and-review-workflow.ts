import { createStep, createWorkflow } from '@mastra/core/workflows'

import { reviewDeveloperSession, roundSchema, roundTaskSchema, runDeveloperSession } from '@/rounds'

import { developedRoundTaskSchema } from './develop-and-review-workflow.schemas.js'
import type {
  TCreateDevelopAndReviewWorkflowOptions,
  TDevelopAndReviewWorkflow
} from './develop-and-review-workflow.types.js'
import { DEVELOP_AND_REVIEW_WORKFLOW_ID } from './develop-and-review-workflow-id.js'

export function createDevelopAndReviewWorkflow({
  developer,
  reviewer,
  documentKindPresetByKind,
  tasksDirectory
}: TCreateDevelopAndReviewWorkflowOptions): TDevelopAndReviewWorkflow {
  const roundSettings = {
    workflowId: DEVELOP_AND_REVIEW_WORKFLOW_ID,
    tasksDirectory,
    documentKindPresetByKind
  }
  const developStep = createStep({
    id: 'develop',
    inputSchema: roundTaskSchema,
    outputSchema: developedRoundTaskSchema,
    execute: async ({ inputData, runId }) => ({
      ...inputData,
      developerSession: await runDeveloperSession({
        ...inputData,
        ...roundSettings,
        runId,
        developer
      })
    })
  })
  const reviewStep = createStep({
    id: 'review',
    inputSchema: developedRoundTaskSchema,
    outputSchema: roundSchema,
    execute: ({ inputData, runId }) =>
      reviewDeveloperSession({ ...inputData, ...roundSettings, runId, reviewer })
  })
  return createWorkflow({
    id: DEVELOP_AND_REVIEW_WORKFLOW_ID,
    inputSchema: roundTaskSchema,
    outputSchema: roundSchema
  })
    .then(developStep)
    .then(reviewStep)
    .commit()
}

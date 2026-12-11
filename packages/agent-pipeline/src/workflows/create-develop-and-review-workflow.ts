import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  concludeTaskRounds,
  taskRoundsInputSchema,
  taskRoundsResultSchema,
  taskRoundsSchema
} from '@/rounds'

import { createDevelopCycle } from './create-develop-cycle.js'
import { createOpenTaskStep } from './create-open-task-step.js'
import type {
  TCreateDevelopAndReviewWorkflowOptions,
  TDevelopAndReviewWorkflow
} from './develop-and-review-workflow.types.js'
import { DEVELOP_AND_REVIEW_WORKFLOW_ID } from './develop-and-review-workflow-id.js'

export function createDevelopAndReviewWorkflow({
  developer,
  reviewer,
  documentKindPresetByKind,
  tasksDirectory,
  roundLimit,
  worktreeSettings
}: TCreateDevelopAndReviewWorkflowOptions): TDevelopAndReviewWorkflow {
  const concludeStep = createStep({
    id: 'conclude',
    inputSchema: taskRoundsSchema,
    outputSchema: taskRoundsResultSchema,
    execute: ({ inputData }) => Promise.resolve(concludeTaskRounds(inputData))
  })
  return createWorkflow({
    id: DEVELOP_AND_REVIEW_WORKFLOW_ID,
    inputSchema: taskRoundsInputSchema,
    outputSchema: taskRoundsResultSchema
  })
    .then(createOpenTaskStep({ tasksDirectory, worktreeSettings }))
    .then(
      createDevelopCycle({
        developer,
        reviewer,
        workflowId: DEVELOP_AND_REVIEW_WORKFLOW_ID,
        tasksDirectory,
        documentKindPresetByKind,
        roundLimit
      })
    )
    .then(concludeStep)
    .commit()
}

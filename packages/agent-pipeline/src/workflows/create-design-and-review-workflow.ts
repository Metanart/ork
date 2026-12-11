import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  concludeTaskRounds,
  taskRoundsInputSchema,
  taskRoundsResultSchema,
  taskRoundsSchema
} from '@/rounds'

import { createDesignCycle } from './create-design-cycle.js'
import { createOpenTaskStep } from './create-open-task-step.js'
import type {
  TCreateDesignAndReviewWorkflowOptions,
  TDesignAndReviewWorkflow
} from './design-and-review-workflow.types.js'
import { DESIGN_AND_REVIEW_WORKFLOW_ID } from './design-and-review-workflow-id.js'

export function createDesignAndReviewWorkflow({
  architect,
  reviewer,
  documentKindPresetByKind,
  tasksDirectory,
  roundLimit,
  worktreeSettings
}: TCreateDesignAndReviewWorkflowOptions): TDesignAndReviewWorkflow {
  const concludeStep = createStep({
    id: 'conclude',
    inputSchema: taskRoundsSchema,
    outputSchema: taskRoundsResultSchema,
    execute: ({ inputData }) => Promise.resolve(concludeTaskRounds(inputData))
  })
  return createWorkflow({
    id: DESIGN_AND_REVIEW_WORKFLOW_ID,
    inputSchema: taskRoundsInputSchema,
    outputSchema: taskRoundsResultSchema
  })
    .then(createOpenTaskStep({ tasksDirectory, worktreeSettings }))
    .then(
      createDesignCycle({
        architect,
        reviewer,
        workflowId: DESIGN_AND_REVIEW_WORKFLOW_ID,
        tasksDirectory,
        documentKindPresetByKind,
        roundLimit
      })
    )
    .then(concludeStep)
    .commit()
}

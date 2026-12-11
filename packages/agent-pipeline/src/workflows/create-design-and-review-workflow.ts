import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  concludeTaskRounds,
  openTaskRounds,
  reviewArchitectSession,
  runArchitectSession,
  shouldRepeatRound,
  taskRoundsInputSchema,
  taskRoundsResultSchema,
  taskRoundsSchema
} from '@/rounds'

import { designedTaskRoundsSchema } from './design-and-review-workflow.schemas.js'
import type {
  TCreateDesignAndReviewWorkflowOptions,
  TDesignAndReviewWorkflow
} from './design-and-review-workflow.types.js'
import { DESIGN_AND_REVIEW_WORKFLOW_ID } from './design-and-review-workflow-id.js'
import type { TRoundStep } from './round-step.types.js'

export function createDesignAndReviewWorkflow({
  architect,
  reviewer,
  documentKindPresetByKind,
  tasksDirectory,
  roundLimit,
  worktreeSettings
}: TCreateDesignAndReviewWorkflowOptions): TDesignAndReviewWorkflow {
  const roundSettings = {
    workflowId: DESIGN_AND_REVIEW_WORKFLOW_ID,
    tasksDirectory,
    documentKindPresetByKind
  }
  const openTaskStep = createStep({
    id: 'open-task',
    inputSchema: taskRoundsInputSchema,
    outputSchema: taskRoundsSchema,
    execute: ({ inputData }) => openTaskRounds({ ...inputData, tasksDirectory, worktreeSettings })
  })
  const designStep = createStep({
    id: 'design',
    inputSchema: taskRoundsSchema,
    outputSchema: designedTaskRoundsSchema,
    execute: async ({ inputData, runId }) => ({
      ...inputData,
      architectSession: await runArchitectSession({
        ...inputData,
        ...roundSettings,
        runId,
        architect,
        previousRound: inputData.rounds.at(-1)
      })
    })
  })
  const reviewStep = createStep({
    id: 'review',
    inputSchema: designedTaskRoundsSchema,
    outputSchema: taskRoundsSchema,
    execute: async ({ inputData: { architectSession, ...taskRounds }, runId }) => ({
      ...taskRounds,
      rounds: [
        ...taskRounds.rounds,
        await reviewArchitectSession({
          ...taskRounds,
          ...roundSettings,
          runId,
          reviewer,
          architectSession,
          previousRound: taskRounds.rounds.at(-1)
        })
      ]
    })
  })
  const roundStep = createWorkflow({
    id: 'round',
    inputSchema: taskRoundsSchema,
    outputSchema: taskRoundsSchema
  })
    .then(designStep)
    .then(reviewStep)
    .commit() as TRoundStep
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
    .then(openTaskStep)
    .dountil(roundStep, ({ inputData: { rounds } }) =>
      Promise.resolve(!shouldRepeatRound({ rounds, roundLimit }))
    )
    .then(concludeStep)
    .commit()
}

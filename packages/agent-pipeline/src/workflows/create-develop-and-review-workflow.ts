import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  concludeTaskRounds,
  openTaskRounds,
  reviewDeveloperSession,
  runDeveloperSession,
  shouldRepeatRound,
  taskRoundsInputSchema,
  taskRoundsResultSchema,
  taskRoundsSchema
} from '@/rounds'

import { developedTaskRoundsSchema } from './develop-and-review-workflow.schemas.js'
import type {
  TCreateDevelopAndReviewWorkflowOptions,
  TDevelopAndReviewWorkflow
} from './develop-and-review-workflow.types.js'
import { DEVELOP_AND_REVIEW_WORKFLOW_ID } from './develop-and-review-workflow-id.js'
import type { TRoundStep } from './round-step.types.js'

export function createDevelopAndReviewWorkflow({
  developer,
  reviewer,
  documentKindPresetByKind,
  tasksDirectory,
  roundLimit,
  worktreeSettings
}: TCreateDevelopAndReviewWorkflowOptions): TDevelopAndReviewWorkflow {
  const roundSettings = {
    workflowId: DEVELOP_AND_REVIEW_WORKFLOW_ID,
    tasksDirectory,
    documentKindPresetByKind
  }
  const openTaskStep = createStep({
    id: 'open-task',
    inputSchema: taskRoundsInputSchema,
    outputSchema: taskRoundsSchema,
    execute: ({ inputData }) => openTaskRounds({ ...inputData, tasksDirectory, worktreeSettings })
  })
  const developStep = createStep({
    id: 'develop',
    inputSchema: taskRoundsSchema,
    outputSchema: developedTaskRoundsSchema,
    execute: async ({ inputData, runId }) => ({
      ...inputData,
      developerSession: await runDeveloperSession({
        ...inputData,
        ...roundSettings,
        runId,
        developer,
        previousRound: inputData.rounds.at(-1)
      })
    })
  })
  const reviewStep = createStep({
    id: 'review',
    inputSchema: developedTaskRoundsSchema,
    outputSchema: taskRoundsSchema,
    execute: async ({ inputData: { developerSession, ...taskRounds }, runId }) => ({
      ...taskRounds,
      rounds: [
        ...taskRounds.rounds,
        await reviewDeveloperSession({
          ...taskRounds,
          ...roundSettings,
          runId,
          reviewer,
          developerSession,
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
    .then(developStep)
    .then(reviewStep)
    .commit() as TRoundStep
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
    .then(openTaskStep)
    .dountil(roundStep, ({ inputData: { rounds } }) =>
      Promise.resolve(!shouldRepeatRound({ rounds, roundLimit }))
    )
    .then(concludeStep)
    .commit()
}

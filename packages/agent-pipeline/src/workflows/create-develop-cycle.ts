import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  reviewDeveloperSession,
  runDeveloperSession,
  shouldRepeatRound,
  taskRoundsSchema
} from '@/rounds'

import { developedTaskRoundsSchema } from './develop-cycle.schemas.js'
import type {
  TCreateDevelopCycleOptions,
  TDevelopCycle,
  TRoundStep
} from './workflow-steps.types.js'

export function createDevelopCycle({
  developer,
  reviewer,
  workflowId,
  tasksDirectory,
  documentKindPresetByKind,
  roundLimit
}: TCreateDevelopCycleOptions): TDevelopCycle {
  const roundSettings = { workflowId, tasksDirectory, documentKindPresetByKind }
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
  return createWorkflow({
    id: 'develop-cycle',
    inputSchema: taskRoundsSchema,
    outputSchema: taskRoundsSchema
  })
    .dountil(roundStep, ({ inputData: { rounds } }) =>
      Promise.resolve(!shouldRepeatRound({ rounds, roundLimit }))
    )
    .commit() as TDevelopCycle
}

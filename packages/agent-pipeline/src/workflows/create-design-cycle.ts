import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  reviewArchitectSession,
  runArchitectSession,
  shouldRepeatRound,
  taskRoundsSchema
} from '@/rounds'

import { designedTaskRoundsSchema } from './design-cycle.schemas.js'
import type { TCreateDesignCycleOptions, TDesignCycle, TRoundStep } from './workflow-steps.types.js'

export function createDesignCycle({
  architect,
  reviewer,
  workflowId,
  tasksDirectory,
  documentKindPresetByKind,
  roundLimit
}: TCreateDesignCycleOptions): TDesignCycle {
  const roundSettings = { workflowId, tasksDirectory, documentKindPresetByKind }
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
  return createWorkflow({
    id: 'design-cycle',
    inputSchema: taskRoundsSchema,
    outputSchema: taskRoundsSchema
  })
    .dountil(roundStep, ({ inputData: { rounds } }) =>
      Promise.resolve(!shouldRepeatRound({ rounds, roundLimit }))
    )
    .commit() as TDesignCycle
}

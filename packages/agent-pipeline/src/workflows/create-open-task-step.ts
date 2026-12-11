import { createStep } from '@mastra/core/workflows'

import { openTaskRounds, taskRoundsInputSchema, taskRoundsSchema } from '@/rounds'

import type { TCreateOpenTaskStepOptions, TOpenTaskStep } from './workflow-steps.types.js'

export function createOpenTaskStep({
  tasksDirectory,
  worktreeSettings
}: TCreateOpenTaskStepOptions): TOpenTaskStep {
  return createStep({
    id: 'open-task',
    inputSchema: taskRoundsInputSchema,
    outputSchema: taskRoundsSchema,
    execute: ({ inputData }) => openTaskRounds({ ...inputData, tasksDirectory, worktreeSettings })
  })
}

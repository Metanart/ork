import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  pipelineRunSchema,
  reviewPipelineWorkStep,
  runPipelineWorkStep,
  shouldRepeatPipelineRound,
  startPipelineCycle
} from '@/pipelines'

import { workedPipelineRunSchema } from './pipeline-workflow.schemas.js'
import type {
  TCreatePipelineCycleOptions,
  TPipelineCycleStep,
  TPipelineRoundStep
} from './pipeline-workflow.types.js'

export function createPipelineCycle({
  workflowId,
  cyclePreset,
  ...pipelineSettings
}: TCreatePipelineCycleOptions): TPipelineCycleStep {
  const startStep = createStep({
    id: 'start',
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunSchema,
    execute: ({ inputData, bail }) =>
      Promise.resolve(
        startPipelineCycle({ pipelineRun: inputData, cycleName: cyclePreset.name }) ??
          bail(inputData)
      )
  })
  const workStep = createStep({
    id: 'work',
    inputSchema: pipelineRunSchema,
    outputSchema: workedPipelineRunSchema,
    execute: async ({ inputData, runId }) => ({
      ...inputData,
      workSession: await runPipelineWorkStep({
        ...pipelineSettings,
        runId,
        workflowId,
        pipelineRun: inputData,
        cyclePreset
      })
    })
  })
  const reviewStep = createStep({
    id: 'review',
    inputSchema: workedPipelineRunSchema,
    outputSchema: pipelineRunSchema,
    execute: ({ inputData: { workSession, ...pipelineRun }, runId }) =>
      reviewPipelineWorkStep({
        ...pipelineSettings,
        runId,
        workflowId,
        pipelineRun,
        cyclePreset,
        workSession
      })
  })
  const roundStep = createWorkflow({
    id: 'round',
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunSchema
  })
    .then(workStep)
    .then(reviewStep)
    .commit() as TPipelineRoundStep
  return createWorkflow({
    id: cyclePreset.name,
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunSchema
  })
    .then(startStep)
    .dountil(roundStep, ({ inputData }) =>
      Promise.resolve(!shouldRepeatPipelineRound({ pipelineRun: inputData, cyclePreset }))
    )
    .commit() as TPipelineCycleStep
}

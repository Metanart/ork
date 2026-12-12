import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  pipelineRunSchema,
  reviewPipelineWorkStep,
  runPipelineWorkStep,
  shouldRepeatPipelineRound,
  startPipelineCycle,
  stopPipelineRunAtLimits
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
  pipelineLimits,
  ...pipelineSettings
}: TCreatePipelineCycleOptions): TPipelineCycleStep {
  const startStep = createStep({
    id: 'start',
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunSchema,
    execute: ({ inputData, bail }) => {
      const startedRun = startPipelineCycle({ pipelineRun: inputData, cycleName: cyclePreset.name })
      if (startedRun === undefined) {
        return Promise.resolve(bail(inputData))
      }
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: inputData,
        pipelineLimits,
        startingScope: 'cycle',
        currentTime: Date.now()
      })
      return Promise.resolve(stoppedRun === undefined ? startedRun : bail(stoppedRun))
    }
  })
  const startRoundStep = createStep({
    id: 'start-round',
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunSchema,
    execute: ({ inputData, bail }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: inputData,
        pipelineLimits,
        startingScope: 'round',
        currentTime: Date.now()
      })
      return Promise.resolve(stoppedRun === undefined ? inputData : bail(stoppedRun))
    }
  })
  const workStep = createStep({
    id: 'work',
    inputSchema: pipelineRunSchema,
    outputSchema: workedPipelineRunSchema,
    execute: async ({ inputData, runId }) => {
      const { sessions, stop } = await runPipelineWorkStep({
        ...pipelineSettings,
        runId,
        workflowId,
        pipelineRun: inputData,
        cyclePreset,
        pipelineLimits
      })
      return { ...inputData, ...(stop === undefined ? {} : { stop }), workSessions: sessions }
    }
  })
  const reviewStep = createStep({
    id: 'review',
    inputSchema: workedPipelineRunSchema,
    outputSchema: pipelineRunSchema,
    execute: ({ inputData: { workSessions, ...pipelineRun }, runId }) =>
      reviewPipelineWorkStep({
        ...pipelineSettings,
        runId,
        workflowId,
        pipelineRun,
        cyclePreset,
        workSessions,
        pipelineLimits
      })
  })
  const roundStep = createWorkflow({
    id: 'round',
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunSchema
  })
    .then(startRoundStep)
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

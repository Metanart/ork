import { createStep, createWorkflow } from '@mastra/core/workflows'

import {
  concludeDesignThenDevelop,
  designThenDevelopResultSchema,
  handOverDesign,
  taskRoundsInputSchema,
  taskRoundsSchema,
  type TDesignThenDevelopResult
} from '@/rounds'

import { createDesignCycle } from './create-design-cycle.js'
import { createDevelopCycle } from './create-develop-cycle.js'
import { createOpenTaskStep } from './create-open-task-step.js'
import type {
  TCreateDesignThenDevelopWorkflowOptions,
  TDesignThenDevelopWorkflow
} from './design-then-develop-workflow.types.js'
import { DESIGN_THEN_DEVELOP_WORKFLOW_ID } from './design-then-develop-workflow-id.js'

export function createDesignThenDevelopWorkflow({
  architect,
  developer,
  reviewer,
  documentKindPresetByKind,
  tasksDirectory,
  roundLimit,
  worktreeSettings
}: TCreateDesignThenDevelopWorkflowOptions): TDesignThenDevelopWorkflow {
  const cycleSettings = {
    workflowId: DESIGN_THEN_DEVELOP_WORKFLOW_ID,
    tasksDirectory,
    documentKindPresetByKind,
    roundLimit
  }
  const designCycle = createDesignCycle({ architect, reviewer, ...cycleSettings })
  const handOverDesignStep = createStep({
    id: 'hand-over-design',
    inputSchema: taskRoundsSchema,
    outputSchema: taskRoundsSchema,
    execute: ({ inputData, bail }) =>
      Promise.resolve(
        handOverDesign(inputData) ??
          bail<TDesignThenDevelopResult>(concludeDesignThenDevelop({ designTaskRounds: inputData }))
      )
  })
  const concludeStep = createStep({
    id: 'conclude',
    inputSchema: taskRoundsSchema,
    outputSchema: designThenDevelopResultSchema,
    execute: async ({ inputData, getStepResultAsync }) =>
      concludeDesignThenDevelop({
        designTaskRounds: await getStepResultAsync(designCycle),
        developTaskRounds: inputData
      })
  })
  return createWorkflow({
    id: DESIGN_THEN_DEVELOP_WORKFLOW_ID,
    inputSchema: taskRoundsInputSchema,
    outputSchema: designThenDevelopResultSchema
  })
    .then(createOpenTaskStep({ tasksDirectory, worktreeSettings }))
    .then(designCycle)
    .then(handOverDesignStep)
    .then(createDevelopCycle({ developer, reviewer, ...cycleSettings }))
    .then(concludeStep)
    .commit()
}

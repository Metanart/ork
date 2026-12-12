import { createStep, createWorkflow } from '@mastra/core/workflows'

import type { TPipelinePreset } from '@metanart/agent-pipeline-builder'

import { createIssueTaskId, formatIssueTask } from '@/github'
import {
  concludePipelineRun,
  openPipelineRun,
  pipelineRunResultSchema,
  pipelineRunSchema,
  refuseUnenforcedPipelineLimits,
  refuseUnsupportedPipelineStopHandlers
} from '@/pipelines'

import { createPipelineCycle } from './create-pipeline-cycle.js'
import { formatIssueChoice, readIssueChoiceNumber } from './issue-choice.js'
import { createPipelineWorkflowInputSchema } from './pipeline-workflow.schemas.js'
import type {
  TCreatePipelineWorkflowOptions,
  TPipelineWorkflow
} from './pipeline-workflow.types.js'
import { WorkflowError } from './workflow-error.js'

const OPEN_TASK_STEP_ID = 'open-task'
const CONCLUDE_STEP_ID = 'conclude'
const WORKFLOW_STEP_IDS: readonly string[] = [OPEN_TASK_STEP_ID, CONCLUDE_STEP_ID]

function refuseCycleNamesOfWorkflowSteps(pipelinePreset: TPipelinePreset): void {
  const cyclePreset = pipelinePreset.cycles.find((pipelineCyclePreset) =>
    WORKFLOW_STEP_IDS.includes(pipelineCyclePreset.name)
  )
  if (cyclePreset !== undefined) {
    throw new WorkflowError(
      'WORKFLOW_STEP_ID_TAKEN',
      `The cycle "${cyclePreset.name}" has the id of a step of the workflow, and the step ids of a workflow must differ`,
      { cycleName: cyclePreset.name }
    )
  }
}

export function createPipelineWorkflow({
  workflowId,
  pipelinePreset,
  worktreeSettings,
  issueSource,
  ...pipelineSettings
}: TCreatePipelineWorkflowOptions): TPipelineWorkflow {
  refuseCycleNamesOfWorkflowSteps(pipelinePreset)
  refuseUnenforcedPipelineLimits(pipelinePreset)
  refuseUnsupportedPipelineStopHandlers(pipelinePreset)
  const inputSchema = createPipelineWorkflowInputSchema(
    issueSource.openIssues.map(formatIssueChoice)
  )
  const openTaskStep = createStep({
    id: OPEN_TASK_STEP_ID,
    inputSchema,
    outputSchema: pipelineRunSchema,
    execute: async ({ inputData: { issue: issueChoice, ...workFolderInput } }) => {
      const issue = await issueSource.readIssue(readIssueChoiceNumber(issueChoice))
      return openPipelineRun({
        ...workFolderInput,
        taskId: createIssueTaskId(issue.number),
        task: formatIssueTask(issue),
        tasksDirectory: pipelineSettings.tasksDirectory,
        worktreeSettings
      })
    }
  })
  const concludeStep = createStep({
    id: CONCLUDE_STEP_ID,
    inputSchema: pipelineRunSchema,
    outputSchema: pipelineRunResultSchema,
    execute: ({ inputData }) => Promise.resolve(concludePipelineRun(inputData))
  })
  const openedWorkflow = createWorkflow({
    id: workflowId,
    inputSchema,
    outputSchema: pipelineRunResultSchema
  }).then(openTaskStep)
  return pipelinePreset.cycles
    .reduce(
      (workflow, cyclePreset) =>
        workflow.then(
          createPipelineCycle({
            ...pipelineSettings,
            workflowId,
            cyclePreset,
            pipelineLimits: pipelinePreset.limits
          })
        ),
      openedWorkflow
    )
    .then(concludeStep)
    .commit()
}

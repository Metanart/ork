import type { DefaultEngineType, Step, Workflow } from '@mastra/core/workflows'

import type {
  TPipelineCyclePreset,
  TPipelinePreset,
  TPipelinePresetByName
} from '@metanart/agent-pipeline-builder'

import type {
  TPipelineRun,
  TPipelineRunInput,
  TPipelineRunResult,
  TPipelineSettings,
  TWorktreeSettings
} from '@/pipelines'

export type TPipelineWorkflowSettings = TPipelineSettings & {
  /** A task that names a base ref gets a worktree only when the workflow has these settings. */
  readonly worktreeSettings?: TWorktreeSettings | undefined
}

export type TCreatePipelineWorkflowOptions = TPipelineWorkflowSettings & {
  /** The id of the workflow, which the journal of a task records for each session. */
  readonly workflowId: string
  readonly pipelinePreset: TPipelinePreset
}

export type TCreatePipelineWorkflowsOptions = TPipelineWorkflowSettings & {
  readonly pipelinePresetByName: TPipelinePresetByName
}

export type TCreatePipelineCycleOptions = TPipelineSettings & {
  readonly workflowId: string
  readonly cyclePreset: TPipelineCyclePreset
  readonly pipelineLimits: TPipelinePreset['limits']
}

export type TPipelineRunStep<GStepId extends string> = Step<
  GStepId,
  unknown,
  TPipelineRun,
  TPipelineRun,
  unknown,
  unknown,
  DefaultEngineType
>

export type TPipelineRoundStep = TPipelineRunStep<'round'>

/** A cycle of a pipeline as a step of its workflow. The id of the step is the name of the cycle. */
export type TPipelineCycleStep = TPipelineRunStep<string>

export type TPipelineWorkflow = Workflow<
  DefaultEngineType,
  Step[],
  string,
  unknown,
  TPipelineRunInput,
  TPipelineRunResult,
  TPipelineRunResult,
  unknown,
  1
>

export type TPipelineWorkflowByName = Readonly<Record<string, TPipelineWorkflow>>

export type TWorkflowErrorCode = 'WORKFLOW_STEP_ID_TAKEN'

export type TWorkflowErrorDetails = Readonly<Record<string, string>>

import type { DefaultEngineType, Step, Workflow } from '@mastra/core/workflows'

import type {
  TDesignRoundAgents,
  TRoundSettings,
  TTaskRoundsInput,
  TTaskRoundsResult,
  TWorktreeSettings
} from '@/rounds'

import type { DESIGN_AND_REVIEW_WORKFLOW_ID } from './design-and-review-workflow-id.js'

export type TCreateDesignAndReviewWorkflowOptions = TDesignRoundAgents &
  TRoundSettings & {
    readonly roundLimit: number
    readonly worktreeSettings?: TWorktreeSettings | undefined
  }

export type TDesignAndReviewWorkflow = Workflow<
  DefaultEngineType,
  Step[],
  typeof DESIGN_AND_REVIEW_WORKFLOW_ID,
  unknown,
  TTaskRoundsInput,
  TTaskRoundsResult,
  TTaskRoundsResult,
  unknown,
  1
>

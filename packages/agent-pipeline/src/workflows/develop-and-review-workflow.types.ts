import type { DefaultEngineType, Step, Workflow } from '@mastra/core/workflows'

import type {
  TRoundAgents,
  TRoundSettings,
  TRoundTask,
  TTaskRounds,
  TTaskRoundsResult
} from '@/rounds'

import type { DEVELOP_AND_REVIEW_WORKFLOW_ID } from './develop-and-review-workflow-id.js'

export type TCreateDevelopAndReviewWorkflowOptions = TRoundAgents &
  TRoundSettings & {
    readonly roundLimit: number
  }

export type TRoundStep = Step<
  'round',
  unknown,
  TTaskRounds,
  TTaskRounds,
  unknown,
  unknown,
  DefaultEngineType
>

export type TDevelopAndReviewWorkflow = Workflow<
  DefaultEngineType,
  Step[],
  typeof DEVELOP_AND_REVIEW_WORKFLOW_ID,
  unknown,
  TRoundTask,
  TTaskRoundsResult,
  TTaskRoundsResult,
  unknown,
  1
>

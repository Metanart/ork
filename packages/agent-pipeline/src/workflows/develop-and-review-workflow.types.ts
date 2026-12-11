import type { DefaultEngineType, Step, Workflow } from '@mastra/core/workflows'

import type { TRound, TRoundAgents, TRoundSettings, TRoundTask } from '@/rounds'

import type { DEVELOP_AND_REVIEW_WORKFLOW_ID } from './develop-and-review-workflow-id.js'

export type TCreateDevelopAndReviewWorkflowOptions = TRoundAgents & TRoundSettings

export type TDevelopAndReviewWorkflow = Workflow<
  DefaultEngineType,
  Step[],
  typeof DEVELOP_AND_REVIEW_WORKFLOW_ID,
  unknown,
  TRoundTask,
  TRound,
  TRound,
  unknown,
  1
>

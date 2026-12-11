import type { DefaultEngineType, Step, Workflow } from '@mastra/core/workflows'

import type {
  TDesignRoundAgents,
  TDesignThenDevelopResult,
  TRoundAgents,
  TRoundSettings,
  TTaskRoundsInput,
  TWorktreeSettings
} from '@/rounds'

import type { DESIGN_THEN_DEVELOP_WORKFLOW_ID } from './design-then-develop-workflow-id.js'

export type TCreateDesignThenDevelopWorkflowOptions = TRoundAgents &
  TDesignRoundAgents &
  TRoundSettings & {
    readonly roundLimit: number
    readonly worktreeSettings?: TWorktreeSettings | undefined
  }

export type TDesignThenDevelopWorkflow = Workflow<
  DefaultEngineType,
  Step[],
  typeof DESIGN_THEN_DEVELOP_WORKFLOW_ID,
  unknown,
  TTaskRoundsInput,
  TDesignThenDevelopResult,
  TDesignThenDevelopResult,
  unknown,
  1
>

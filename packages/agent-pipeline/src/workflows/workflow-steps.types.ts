import type { DefaultEngineType, Step } from '@mastra/core/workflows'

import type {
  TDesignRoundAgents,
  TRoundAgents,
  TRoundSettings,
  TTaskRounds,
  TTaskRoundsInput,
  TWorktreeSettings
} from '@/rounds'

export type TTaskRoundsStep<GStepId extends string> = Step<
  GStepId,
  unknown,
  TTaskRounds,
  TTaskRounds,
  unknown,
  unknown,
  DefaultEngineType
>

export type TRoundStep = TTaskRoundsStep<'round'>

export type TDesignCycle = TTaskRoundsStep<'design-cycle'>

export type TDevelopCycle = TTaskRoundsStep<'develop-cycle'>

export type TOpenTaskStep = Step<
  'open-task',
  unknown,
  TTaskRoundsInput,
  TTaskRounds,
  unknown,
  unknown,
  DefaultEngineType
>

export type TCreateOpenTaskStepOptions = Pick<TRoundSettings, 'tasksDirectory'> & {
  readonly worktreeSettings?: TWorktreeSettings | undefined
}

export type TCycleSettings = TRoundSettings & {
  readonly workflowId: string
  readonly roundLimit: number
}

export type TCreateDesignCycleOptions = TDesignRoundAgents & TCycleSettings

export type TCreateDevelopCycleOptions = TRoundAgents & TCycleSettings

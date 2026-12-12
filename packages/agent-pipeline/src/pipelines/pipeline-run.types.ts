import type { z } from 'zod'

import type {
  TAgentPresetByName,
  TDocumentKindPresetByKind,
  TPipelineCyclePreset,
  TPipelineGivenDocument,
  TPipelinePreset,
  TPipelineStepKind,
  TPipelineStepPreset,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

import type { TAgentByName, TGivenDocument, TRunAgentSessionOptions } from '@/agents'
import type { TTaskFolder } from '@/tasks'

import type {
  finishedDocumentSchema,
  pipelineCycleRunSchema,
  pipelineRoundOutcomeSchema,
  pipelineRoundSchema,
  pipelineRunEndSchema,
  pipelineRunInputSchema,
  pipelineRunResultSchema,
  pipelineRunSchema,
  pipelineSessionSchema,
  pipelineStopSchema
} from './pipeline-run.schemas.js'

export type TFinishedDocument = z.infer<typeof finishedDocumentSchema>

export type TPipelineSession = z.infer<typeof pipelineSessionSchema>

export type TPipelineRoundOutcome = z.infer<typeof pipelineRoundOutcomeSchema>

export type TPipelineRound = z.infer<typeof pipelineRoundSchema>

export type TPipelineCycleRun = z.infer<typeof pipelineCycleRunSchema>

export type TPipelineStop = z.infer<typeof pipelineStopSchema>

export type TPipelineRun = z.infer<typeof pipelineRunSchema>

export type TPipelineRunEnd = z.infer<typeof pipelineRunEndSchema>

export type TPipelineRunResult = z.infer<typeof pipelineRunResultSchema>

export type TPipelineRunInput = z.infer<typeof pipelineRunInputSchema>

/** Where the worktree of a task that names a base ref comes from and where it goes. */
export type TWorktreeSettings = {
  readonly repositoryDirectory: string
  readonly worktreesDirectory: string
}

export type TOpenPipelineRunOptions = TPipelineRunInput &
  Pick<TPipelineSettings, 'tasksDirectory'> & {
    readonly worktreeSettings?: TWorktreeSettings | undefined
  }

export type TPipelineAgent = Pick<TRunAgentSessionOptions, 'agent' | 'agentPreset'>

/** The ids of the workflow run that a session belongs to. The journal of the task records them. */
export type TWorkflowRunIds = {
  readonly runId: string
  readonly workflowId: string
}

/** What every step of a pipeline needs besides the run and the preset of its cycle. */
export type TPipelineSettings = {
  readonly tasksDirectory: string
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  /** The agent of a step is the agent of the name that the preset of the step gives. */
  readonly agentByName: TAgentByName
  readonly agentPresetByName: TAgentPresetByName
}

export type TRunPipelineWorkStepOptions = TWorkflowRunIds &
  TPipelineSettings & {
    readonly pipelineRun: TPipelineRun
    /** The preset of a cycle that the run has started. */
    readonly cyclePreset: TPipelineCyclePreset
    readonly pipelineLimits: TPipelinePreset['limits']
  }

export type TReviewPipelineWorkStepOptions = TRunPipelineWorkStepOptions & {
  /** The session of the work step in the round that the review step ends. */
  readonly workSession: TPipelineSession
}

export type TRunPipelineStepSessionOptions = TRunPipelineWorkStepOptions & {
  readonly stepKind: TPipelineStepKind
  readonly currentRoundSessions: readonly TPipelineSession[]
}

export type TRunPipelineSessionOptions = TWorkflowRunIds & {
  readonly taskFolder: TTaskFolder
  readonly workDirectory: string
  readonly stepKind: TPipelineStepKind
  readonly agentPresetName: string
  readonly pipelineAgent: TPipelineAgent
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  readonly sessionTask: string
  readonly givenDocuments: readonly TGivenDocument[]
  readonly limitInstructions: readonly string[]
  readonly tokenAllowance?: number
  readonly deadline?: number
}

export type TResolvePipelineGivenDocumentsOptions = {
  readonly pipelineRun: TPipelineRun
  readonly cycleRun: TPipelineCycleRun
  readonly stepPreset: TPipelineStepPreset
  readonly taskFile: string
  readonly currentRoundSessions: readonly TPipelineSession[]
}

/** A given document that a step of the pipeline wrote. */
export type TStepGivenDocument = Exclude<TPipelineGivenDocument, { source: 'task' }>

/** The sessions of the round that a given document of a step comes from. */
export type TStepGivenDocumentSource = {
  readonly cycleName: string
  readonly sessions: readonly TPipelineSession[]
}

export type TFindSessionDocumentPathOptions = TStepGivenDocumentSource & {
  readonly taskDirectory: string
  readonly stepKind: TPipelineStepKind
  readonly documentKind: TWrittenDocumentKind
}

export type TSelectPipelineAgentOptions = Pick<
  TPipelineSettings,
  'agentByName' | 'agentPresetByName'
> & {
  readonly agentPresetName: string
}

export type TStartPipelineCycleOptions = {
  readonly pipelineRun: TPipelineRun
  readonly cycleName: string
}

export type TShouldRepeatPipelineRoundOptions = {
  readonly pipelineRun: TPipelineRun
  readonly cyclePreset: TPipelineCyclePreset
}

export type TAddPipelineRoundOptions = {
  readonly pipelineRun: TPipelineRun
  readonly cycleName: string
  readonly round: TPipelineRound
}

export type TPipelineErrorCode =
  | 'PIPELINE_AGENT_MISSING'
  | 'PIPELINE_CYCLE_NOT_STARTED'
  | 'PIPELINE_DOCUMENT_MISSING'
  | 'PIPELINE_LIMIT_NOT_ENFORCED'
  | 'PIPELINE_REPOSITORY_MISSING'
  | 'PIPELINE_WORK_FOLDER_CONFLICT'

export type TPipelineErrorDetails = Readonly<Record<string, string>>

type TPipelineLimitSettings = TPipelinePreset['limits']

type TPipelineCycleLimitSettings = TPipelineCyclePreset['limits']

export type TPipelineStopEffect = NonNullable<
  TPipelineLimitSettings[keyof TPipelineLimitSettings]
>['stopEffect']

type TPipelineRoundLimitSettings = TPipelineCyclePreset['round']['limits']

type TPipelineStepLimitSettings = TPipelineStepPreset['limits']

export type TEnforcedPipelineLimit =
  | {
      readonly scope: 'pipeline'
      readonly limit: keyof TPipelineLimitSettings
      readonly stopEffect: TPipelineStopEffect
    }
  | {
      readonly scope: 'cycle'
      readonly limit: keyof TPipelineCycleLimitSettings
      readonly stopEffect: NonNullable<
        TPipelineCycleLimitSettings[keyof TPipelineCycleLimitSettings]
      >['stopEffect']
    }
  | {
      readonly scope: 'round'
      readonly limit: keyof TPipelineRoundLimitSettings
      readonly stopEffect: NonNullable<
        TPipelineRoundLimitSettings[keyof TPipelineRoundLimitSettings]
      >['stopEffect']
    }
  | {
      readonly scope: 'pipeline-step'
      readonly limit: keyof TPipelineStepLimitSettings
      readonly stopEffect: NonNullable<
        TPipelineStepLimitSettings[keyof TPipelineStepLimitSettings]
      >['stopEffect']
    }

export type TPipelineLimitScopeDetails =
  | { readonly scope: 'pipeline' }
  | { readonly scope: 'cycle' | 'round'; readonly cycleName: string }
  | { readonly scope: 'pipeline-step'; readonly cycleName: string; readonly stepKind: string }

export type TPipelineLimitScopeSettings = {
  readonly scopeDetails: TPipelineLimitScopeDetails
  readonly limitSettings: Readonly<Record<string, { readonly stopEffect: string } | null>>
}

export type TPipelineStartingScope = Exclude<TPipelineLimitScopeDetails['scope'], 'pipeline'>

export type TCountPipelineLimitUsageOptions = Pick<
  TStopPipelineRunAtLimitsOptions,
  'pipelineRun' | 'currentTime'
>

export type TPipelineLimitUsageCounter = {
  readonly limit: TPipelineStop['limit']
  readonly countUsage: (options: TCountPipelineLimitUsageOptions) => number
}

export type TResolvePipelineDeadlineOptions = Pick<
  TResolvePipelineTokenAllowanceOptions,
  'pipelineRun' | 'pipelineLimits'
>

export type TResolvePipelineTokenAllowanceOptions = {
  readonly pipelineRun: TPipelineRun
  readonly currentRoundSessions: readonly TPipelineSession[]
  readonly pipelineLimits: TPipelinePreset['limits']
}

export type TStopPipelineRunAtLimitsOptions = {
  readonly pipelineRun: TPipelineRun
  readonly pipelineLimits: TPipelinePreset['limits']
  readonly startingScope: TPipelineStartingScope
  readonly currentTime: number
}

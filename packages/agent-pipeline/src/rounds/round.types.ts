import type { z } from 'zod'

import type {
  TAgentPresetByName,
  TDocumentKindPresetByKind,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

import type { TAgentByName, TGivenDocument, TRunAgentSessionOptions } from '@/agents'
import type { TTaskFolder } from '@/tasks'

import type {
  designThenDevelopResultSchema,
  finishedDocumentSchema,
  roundOutcomeSchema,
  roundSchema,
  roundSessionSchema,
  roundTaskSchema,
  taskRoundsInputSchema,
  taskRoundsResultSchema,
  taskRoundsSchema
} from './round.schemas.js'
import type { ROUND_ROLES } from './round-roles.js'

export type TRoundRole = (typeof ROUND_ROLES)[number]

export type TRoundTask = z.infer<typeof roundTaskSchema>

export type TFinishedDocument = z.infer<typeof finishedDocumentSchema>

export type TRoundSession = z.infer<typeof roundSessionSchema>

export type TRoundOutcome = z.infer<typeof roundOutcomeSchema>

export type TRound = z.infer<typeof roundSchema>

export type TTaskRoundsInput = z.infer<typeof taskRoundsInputSchema>

export type TTaskRounds = z.infer<typeof taskRoundsSchema>

export type TTaskRoundsResult = z.infer<typeof taskRoundsResultSchema>

export type TDesignThenDevelopResult = z.infer<typeof designThenDevelopResultSchema>

export type TRoundAgent = Pick<TRunAgentSessionOptions, 'agent' | 'agentPreset'>

export type TRoundAgents = {
  readonly developer: TRoundAgent
  readonly reviewer: TRoundAgent
}

export type TDesignRoundAgents = {
  readonly architect: TRoundAgent
  readonly reviewer: TRoundAgent
}

export type TRoundRun = {
  readonly runId: string
  readonly workflowId: string
}

export type TRoundSettings = {
  readonly tasksDirectory: string
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
}

export type TRunDeveloperSessionOptions = TRoundTask &
  TRoundRun &
  TRoundSettings & {
    readonly developer: TRoundAgent
    readonly designPath?: string | undefined
    readonly previousRound?: TRound | undefined
  }

export type TReviewDeveloperSessionOptions = TRoundTask &
  TRoundRun &
  TRoundSettings & {
    readonly reviewer: TRoundAgent
    readonly developerSession: TRoundSession
    readonly designPath?: string | undefined
    readonly previousRound?: TRound | undefined
  }

export type TRunArchitectSessionOptions = TRoundTask &
  TRoundRun &
  TRoundSettings & {
    readonly architect: TRoundAgent
    readonly previousRound?: TRound | undefined
  }

export type TReviewArchitectSessionOptions = TRoundTask &
  TRoundRun &
  TRoundSettings & {
    readonly reviewer: TRoundAgent
    readonly architectSession: TRoundSession
    readonly previousRound?: TRound | undefined
  }

export type TWorktreeSettings = {
  readonly repositoryDirectory: string
  readonly worktreesDirectory: string
}

export type TOpenTaskRoundsOptions = TTaskRoundsInput &
  Pick<TRoundSettings, 'tasksDirectory'> & {
    readonly worktreeSettings?: TWorktreeSettings | undefined
  }

export type TConcludeDesignThenDevelopOptions = {
  readonly designTaskRounds: TTaskRounds
  readonly developTaskRounds?: TTaskRounds | undefined
}

export type TShouldRepeatRoundOptions = {
  readonly rounds: readonly TRound[]
  readonly roundLimit: number
}

export type TResolveRoundDocumentPathOptions = {
  readonly taskDirectory: string
  readonly round: TRound
  readonly role: TRoundRole
  readonly documentKind: TWrittenDocumentKind
}

export type TRunRoundSessionOptions = TRoundRun & {
  readonly taskFolder: TTaskFolder
  readonly workDirectory: string | undefined
  readonly role: TRoundRole
  readonly roundAgent: TRoundAgent
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  readonly sessionTask: string
  readonly givenDocuments: readonly TGivenDocument[]
}

export type TDeveloperSessionTaskOptions = {
  readonly taskFileName: string
  readonly designFileName?: string | undefined
}

export type TReviewerSessionTaskOptions = TDeveloperSessionTaskOptions & {
  readonly reportFileName: string
}

export type TRepeatedSessionTaskOptions = TReviewerSessionTaskOptions & {
  readonly findingsFileName: string
}

export type TDesignReviewerSessionTaskOptions = {
  readonly taskFileName: string
  readonly designFileName: string
}

export type TRepeatedDesignSessionTaskOptions = TDesignReviewerSessionTaskOptions & {
  readonly findingsFileName: string
}

export type TSelectRoundAgentsOptions = {
  readonly agentByName: TAgentByName
  readonly agentPresetByName: TAgentPresetByName
}

export type TRoundErrorCode =
  | 'ROUND_AGENT_MISSING'
  | 'ROUND_DOCUMENT_MISSING'
  | 'ROUND_WORK_FOLDER_CONFLICT'
  | 'ROUND_REPOSITORY_MISSING'

export type TRoundErrorDetails = Readonly<Record<string, string>>

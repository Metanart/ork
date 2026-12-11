import type { z } from 'zod'

import type {
  TAgentPresetByName,
  TDocumentKindPresetByKind
} from '@metanart/agent-pipeline-builder'

import type { TAgentByName, TRunAgentSessionOptions } from '@/agents'
import type { TTaskFolder } from '@/tasks'

import type {
  finishedDocumentSchema,
  roundOutcomeSchema,
  roundSchema,
  roundSessionSchema,
  roundTaskSchema
} from './round.schemas.js'
import type { ROUND_ROLES } from './round-roles.js'

export type TRoundRole = (typeof ROUND_ROLES)[number]

export type TRoundTask = z.infer<typeof roundTaskSchema>

export type TFinishedDocument = z.infer<typeof finishedDocumentSchema>

export type TRoundSession = z.infer<typeof roundSessionSchema>

export type TRoundOutcome = z.infer<typeof roundOutcomeSchema>

export type TRound = z.infer<typeof roundSchema>

export type TRoundAgent = Pick<TRunAgentSessionOptions, 'agent' | 'agentPreset'>

export type TRoundAgents = Readonly<Record<TRoundRole, TRoundAgent>>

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
  }

export type TReviewDeveloperSessionOptions = TRoundTask &
  TRoundRun &
  TRoundSettings & {
    readonly reviewer: TRoundAgent
    readonly developerSession: TRoundSession
  }

export type TRunRoundSessionOptions = TRoundRun & {
  readonly taskFolder: TTaskFolder
  readonly workDirectory: string | undefined
  readonly role: TRoundRole
  readonly roundAgent: TRoundAgent
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  readonly sessionTask: string
  readonly givenDocumentPaths: readonly string[]
}

export type TReviewerSessionTaskOptions = {
  readonly taskFileName: string
  readonly reportFileName: string
}

export type TSelectRoundAgentsOptions = {
  readonly agentByName: TAgentByName
  readonly agentPresetByName: TAgentPresetByName
}

export type TRoundErrorCode = 'ROUND_AGENT_MISSING'

export type TRoundErrorDetails = Readonly<Record<string, string>>

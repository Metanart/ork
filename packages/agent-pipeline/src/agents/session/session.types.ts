import type { Agent } from '@mastra/core/agent'

import type {
  TAgentPreset,
  TAgentVerdict,
  TDocumentKindPresetByKind,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

import type { TGivenDocument } from '../given-documents/given-documents.types.js'

import type { AGENT_SESSION_END_REASONS } from './agent-session-end-reasons.js'

export type TSessionDirectories = {
  readonly sessionDirectory: string
  readonly workDirectory?: string
}

export type TRunAgentSessionOptions = TSessionDirectories & {
  readonly agent: Agent
  readonly agentPreset: TAgentPreset
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
  readonly task: string
  /** The documents that the session gets to read, in the order in which the agent is told about them. */
  readonly givenDocuments?: readonly TGivenDocument[]
  /** The text that leads in the list of the given documents. */
  readonly givenDocumentInstructions?: string
  /** Texts about the limits of the scopes that the session runs in, such as a step of a pipeline. The agent gets them after its instructions. */
  readonly limitInstructions?: readonly string[]
  readonly tokenAllowance?: number
  readonly deadline?: number
}

export type TAgentSessionAllowances = {
  readonly tokenAllowance: number | undefined
  readonly deadline: number | undefined
}

export type TAgentSessionEndReason = (typeof AGENT_SESSION_END_REASONS)[number]

export type TAgentSessionStopEndReason = Exclude<TAgentSessionEndReason, 'agent-ended'>

export type TSessionPreset = TAgentPreset['session']

export type TAgentSessionLimit = keyof TSessionPreset['limits']

export type TAgentToolCall = {
  readonly toolName: string
  readonly input: unknown
}

export type TAgentStep = {
  readonly toolCalls: readonly TAgentToolCall[]
  readonly totalTokenCount: number
}

export type TAgentSessionLimitWarning = {
  readonly threshold: number
  readonly instructions: string
}

export type TAgentSessionStopNotice = {
  readonly instructions: string
  readonly reservedAgentStepCount: number
}

export type TAgentStepPlan = {
  readonly agentStepLimit: number
  readonly agentStepAllowance: number
  readonly repeatedAgentStepLimit: number
  readonly agentStepWarning: TAgentSessionLimitWarning | undefined
  readonly repeatedAgentStepWarning: TAgentSessionLimitWarning | undefined
  readonly durationLimitEnd: number
  readonly tokenLimit: number
  readonly toolCallLimit: number
  readonly durationWarning: TAgentSessionLimitWarning | undefined
  readonly tokenWarning: TAgentSessionLimitWarning | undefined
  readonly toolCallWarning: TAgentSessionLimitWarning | undefined
  readonly stopNotice: TAgentSessionStopNotice | undefined
  readonly tokenAllowance: number
  readonly deadline: number
}

export type TAgentStepClock = {
  readonly recordFinishTimes: (agentStepCount: number) => readonly number[]
}

export type TAgentSessionStop = {
  readonly endReason: TAgentSessionStopEndReason
  readonly agentStepCount: number
  readonly reservedAgentStepCount: number
}

export type TAgentSessionUsageLimit = {
  readonly endReason: TAgentSessionStopEndReason
  readonly usageByAgentStep: readonly number[]
  readonly maximum: number
}

export type TAgentSessionOutcome = {
  readonly endReason: TAgentSessionEndReason
  readonly finishedDocumentKinds: readonly TWrittenDocumentKind[]
  readonly verdict: TAgentVerdict | null
  readonly agentStepCount: number
  readonly inputTokenCount: number
  readonly outputTokenCount: number
  readonly cachedInputTokenCount: number
  readonly totalTokenCount: number
}

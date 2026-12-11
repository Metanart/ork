import type { Agent } from '@mastra/core/agent'

import type {
  TAgentPreset,
  TAgentVerdict,
  TDocumentKindPresetByKind,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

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
  readonly givenDocumentPaths?: readonly string[]
}

export type TAgentSessionEndReason = (typeof AGENT_SESSION_END_REASONS)[number]

export type TSessionPreset = TAgentPreset['session']

export type TAgentStepNotice = {
  readonly agentStepCount: number
  readonly instructions: string
}

export type TAgentStepPlan = {
  readonly agentStepLimit: number
  readonly agentStepAllowance: number
  readonly notices: readonly TAgentStepNotice[]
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

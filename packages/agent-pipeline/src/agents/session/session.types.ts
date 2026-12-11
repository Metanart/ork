import type { Agent } from '@mastra/core/agent'

import type {
  TAgentPreset,
  TAgentVerdict,
  TDocumentKindPresetByKind,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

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

export type TAgentSessionEndReason = 'agent-ended' | 'agent-step-limit'

export type TAgentSessionOutcome = {
  readonly endReason: TAgentSessionEndReason
  readonly finishedDocumentKinds: readonly TWrittenDocumentKind[]
  readonly verdict: TAgentVerdict | null
  readonly agentStepCount: number
  readonly inputTokenCount: number
  readonly outputTokenCount: number
}

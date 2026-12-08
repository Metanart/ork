import type { TAgentSessionLimitRule } from '../runtime/resolve-agent-runtime.types.js'
import type { TAgentDocumentKind } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'

export type TSessionUsage = {
  readonly stepNumber: number
  readonly tokenCount: number
  readonly lastStepTokenCount: number
  readonly elapsedMilliseconds: number
}

export type TSessionLimit = Pick<TAgentSessionLimitRule, 'measure' | 'maximum'>

export type TStopWarningSituation = {
  readonly limitRules: readonly TAgentSessionLimitRule[]
  readonly usage: TSessionUsage
  readonly writtenDocumentKinds: readonly TAgentDocumentKind[]
  readonly existingDocumentPaths: readonly string[]
  readonly finishedDocumentPaths: readonly string[]
}

export type TStopWarningProcessorOptions = Pick<
  TStopWarningSituation,
  'limitRules' | 'writtenDocumentKinds'
>

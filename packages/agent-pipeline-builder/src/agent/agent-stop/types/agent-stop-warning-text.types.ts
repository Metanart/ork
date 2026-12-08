import type { TAgentDocumentKind } from '../../agent-document/types/agent-document-kind.types.js'

export type TAgentStopWarningTexts = {
  readonly usedShare: (parameters: {
    readonly usedPercent: number
    readonly limitNoun: string
  }) => string
  readonly closeToLimit: (parameters: {
    readonly scopeName: string
    readonly usedShare: string
  }) => string
  readonly stepsLeft: (parameters: {
    readonly stepsLeft: number
    readonly scopeName: string
    readonly usedShare: string
  }) => string
  readonly atLimit: (parameters: {
    readonly scopeName: string
    readonly modeWarning: string
  }) => string
  readonly completeDocument: (parameters: {
    readonly documentKind: TAgentDocumentKind
    readonly documentPath: string
  }) => string
  readonly lastStep: string
}

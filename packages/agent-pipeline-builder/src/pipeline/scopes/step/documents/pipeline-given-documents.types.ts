import type { TWrittenDocumentKind } from '../../../../document/kinds/document-kinds.types.js'
import type { TPipelineStepKind } from '../kinds/pipeline-step-kinds.types.js'

export type TPipelineRoundReference =
  /** The round that the session runs in. */
  | 'current'
  /** The round before it. A session gets a document of the previous round only when there is a previous round. */
  | 'previous'

/** The result of a step in the last round of an earlier cycle. */
export type TPipelineCycleGivenDocumentDefinition = {
  cycleName: string
  stepKind: TPipelineStepKind
}

/** The result of a step in the current or the previous round of the same cycle. */
export type TPipelineRoundGivenDocumentDefinition = {
  round: TPipelineRoundReference
  stepKind: TPipelineStepKind
}

export type TRoundGivenDocumentsByPipelineStepKind = Readonly<
  Record<TPipelineStepKind, readonly TPipelineRoundGivenDocumentDefinition[]>
>

/** The task of the pipeline. */
export type TPipelineTaskGivenDocument = {
  source: 'task'
  /** What the document is. An adapter shows it to the session next to the file of the document. */
  description: string
}

/** The result of a step in the last round of an earlier cycle. */
export type TPipelineCycleGivenDocument = {
  source: 'cycle'
  cycleName: string
  stepKind: TPipelineStepKind
  documentKind: TWrittenDocumentKind
  /** What the document is. An adapter shows it to the session next to the file of the document. */
  description: string
}

/** The result of a step in the current or the previous round of the same cycle. */
export type TPipelineRoundGivenDocument = {
  source: 'round'
  round: TPipelineRoundReference
  stepKind: TPipelineStepKind
  documentKind: TWrittenDocumentKind
  /** What the document is. An adapter shows it to the session next to the file of the document. */
  description: string
}

/** The handover of the ended session of the same step that the session goes on from. A session gets it only when it goes on from an ended session. */
export type TPipelineHandoverGivenDocument = {
  source: 'handover'
  /** What the document is. An adapter shows it to the session next to the file of the document. */
  description: string
}

export type TPipelineGivenDocument =
  | TPipelineTaskGivenDocument
  | TPipelineCycleGivenDocument
  | TPipelineRoundGivenDocument
  | TPipelineHandoverGivenDocument

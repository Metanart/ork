import type { TRoundGivenDocumentsByPipelineStepKind } from './pipeline-given-documents.types.js'

export const ROUND_GIVEN_DOCUMENTS_BY_PIPELINE_STEP_KIND = {
  work: [
    { round: 'previous', stepKind: 'work' },
    { round: 'previous', stepKind: 'review' }
  ],
  review: [
    { round: 'current', stepKind: 'work' },
    { round: 'previous', stepKind: 'review' }
  ]
} as const satisfies TRoundGivenDocumentsByPipelineStepKind

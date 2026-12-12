import type {
  TPipelineCycleGivenDocument,
  TPipelineRoundGivenDocument,
  TPipelineRoundReference
} from './pipeline-given-documents.types.js'

export const PIPELINE_TASK_GIVEN_DOCUMENT_DESCRIPTION = 'The task.'

export const PIPELINE_HANDOVER_GIVEN_DOCUMENT_DESCRIPTION =
  'The handover of the session of this step that ended before it finished its work: go on with the work from it.'

const ROUND_PHRASE_BY_PIPELINE_ROUND_REFERENCE = {
  current: 'this round',
  previous: 'the previous round'
} as const satisfies Readonly<Record<TPipelineRoundReference, string>>

export function buildPipelineCycleGivenDocumentDescription({
  cycleName,
  stepKind,
  documentKind
}: Omit<TPipelineCycleGivenDocument, 'source' | 'description'>): string {
  return (
    'The ' +
    documentKind +
    ' that the ' +
    stepKind +
    ' step of the cycle "' +
    cycleName +
    '" wrote in its last round.'
  )
}

export function buildPipelineRoundGivenDocumentDescription({
  round,
  stepKind,
  documentKind
}: Omit<TPipelineRoundGivenDocument, 'source' | 'description'>): string {
  return (
    'The ' +
    documentKind +
    ' that the ' +
    stepKind +
    ' step wrote in ' +
    ROUND_PHRASE_BY_PIPELINE_ROUND_REFERENCE[round] +
    '.'
  )
}

export const PIPELINE_GIVEN_DOCUMENT_INSTRUCTIONS =
  'Documents given to you, which you can read and cannot change:'

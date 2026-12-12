import { PIPELINE_REVIEW_STEP_RESULT_DOCUMENT_KIND } from '../scopes/step/kinds/pipeline-review-step-result-document-kind.js'

import type {
  TPipelineResultDocumentKindByStepKind,
  TPipelineRoundPresetDefinition
} from './pipeline-presets.types.js'

export function resolvePipelineResultDocumentKindByStepKind(
  roundDefinition: TPipelineRoundPresetDefinition
): TPipelineResultDocumentKindByStepKind {
  return {
    work: roundDefinition.steps.work.resultDocumentKind,
    review: PIPELINE_REVIEW_STEP_RESULT_DOCUMENT_KIND
  }
}

import type { TPipelineStepKind, TPipelineStepPreset } from '@metanart/agent-pipeline-builder'

import type { TPipelineSession } from './pipeline-run.types.js'
import { AGENT_ENDED_SESSION_END_REASON } from './pipeline-run-ends.js'

export function isPipelineStepFinished(
  stepKind: TPipelineStepKind,
  { resultDocumentKind }: TPipelineStepPreset,
  { endReason, finishedDocuments, verdict }: TPipelineSession
): boolean {
  return (
    endReason === AGENT_ENDED_SESSION_END_REASON &&
    finishedDocuments.some(({ kind }) => kind === resultDocumentKind) &&
    (stepKind === 'work' || verdict !== null)
  )
}

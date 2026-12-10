import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import type { TAgentPipelineBuilderErrorDetails } from '../../errors/agent-pipeline-builder-error.types.js'
import { buildErrorProblems } from '../../errors/build-error-problems.js'

import { documentKindPresetSchema } from './document-kind-presets.schemas.js'
import type { TDocumentKindPreset } from './document-kind-presets.types.js'

export function parseDocumentKindPreset(
  value: unknown,
  errorDetails: TAgentPipelineBuilderErrorDetails = {}
): TDocumentKindPreset {
  const parseResult = documentKindPresetSchema.safeParse(value)

  if (parseResult.success) {
    return parseResult.data
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-document-kind-preset',
    message: 'The value is not a document kind preset that this version of the builder writes.',
    details: errorDetails,
    problems: buildErrorProblems(parseResult.error.issues)
  })
}

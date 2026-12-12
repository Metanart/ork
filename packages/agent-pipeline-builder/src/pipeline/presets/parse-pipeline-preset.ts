import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import type { TAgentPipelineBuilderErrorDetails } from '../../errors/agent-pipeline-builder-error.types.js'
import { buildErrorProblems } from '../../errors/build-error-problems.js'

import { pipelinePresetSchema } from './pipeline-presets.schemas.js'
import type { TPipelinePreset } from './pipeline-presets.types.js'

export function parsePipelinePreset(
  value: unknown,
  errorDetails: TAgentPipelineBuilderErrorDetails = {}
): TPipelinePreset {
  const parseResult = pipelinePresetSchema.safeParse(value)

  if (parseResult.success) {
    return parseResult.data
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-pipeline-preset',
    message: 'The value is not a pipeline preset that this version of the builder writes.',
    details: errorDetails,
    problems: buildErrorProblems(parseResult.error.issues)
  })
}

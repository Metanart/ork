import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import type { TAgentPipelineBuilderErrorDetails } from '../../errors/agent-pipeline-builder-error.types.js'
import { buildErrorProblems } from '../../errors/build-error-problems.js'

import { agentPresetSchema } from './agent-presets.schemas.js'
import type { TAgentPreset } from './agent-presets.types.js'

export function parseAgentPreset(
  value: unknown,
  errorDetails: TAgentPipelineBuilderErrorDetails = {}
): TAgentPreset {
  const parseResult = agentPresetSchema.safeParse(value)

  if (parseResult.success) {
    return parseResult.data
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-agent-preset',
    message: 'The value is not an agent preset that this version of the builder writes.',
    details: errorDetails,
    problems: buildErrorProblems(parseResult.error.issues)
  })
}

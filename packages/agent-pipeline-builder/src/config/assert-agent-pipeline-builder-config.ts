import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'
import type { TAgentPipelineBuilderErrorDetails } from '../errors/agent-pipeline-builder-error.types.js'
import { buildErrorProblems } from '../errors/build-error-problems.js'

import { agentPipelineBuilderConfigSchema } from './agent-pipeline-builder-config.schemas.js'
import type { TAgentPipelineBuilderConfig } from './agent-pipeline-builder-config.types.js'

export function assertAgentPipelineBuilderConfig(
  config: unknown,
  errorDetails: TAgentPipelineBuilderErrorDetails = {}
): asserts config is TAgentPipelineBuilderConfig {
  const parseResult = agentPipelineBuilderConfigSchema.safeParse(config)

  if (parseResult.success) {
    return
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-config',
    message: 'The config has values that the builder does not accept.',
    details: errorDetails,
    problems: buildErrorProblems(parseResult.error.issues)
  })
}

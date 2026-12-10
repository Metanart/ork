import type {
  TAgentPipelineBuilderErrorCode,
  TAgentPipelineBuilderErrorDetails,
  TAgentPipelineBuilderErrorParameters
} from './agent-pipeline-builder-error.types.js'

export class AgentPipelineBuilderError extends Error {
  readonly code: TAgentPipelineBuilderErrorCode
  readonly details: TAgentPipelineBuilderErrorDetails

  constructor(parameters: TAgentPipelineBuilderErrorParameters) {
    super(parameters.message, 'cause' in parameters ? { cause: parameters.cause } : undefined)

    this.name = 'AgentPipelineBuilderError'
    this.code = parameters.code
    this.details = parameters.details
  }
}

import type {
  TAgentPipelineBuilderErrorCode,
  TAgentPipelineBuilderErrorDetails,
  TAgentPipelineBuilderErrorParameters,
  TAgentPipelineBuilderErrorProblem
} from './agent-pipeline-builder-error.types.js'

export class AgentPipelineBuilderError extends Error {
  readonly code: TAgentPipelineBuilderErrorCode
  readonly details: TAgentPipelineBuilderErrorDetails
  readonly problems: readonly TAgentPipelineBuilderErrorProblem[]

  constructor(parameters: TAgentPipelineBuilderErrorParameters) {
    super(parameters.message, 'cause' in parameters ? { cause: parameters.cause } : undefined)

    this.name = 'AgentPipelineBuilderError'
    this.code = parameters.code
    this.details = parameters.details
    this.problems = parameters.problems ?? []
  }
}

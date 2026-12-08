import type { TAgentPresetErrorCode, TAgentPresetErrorDetails } from './agent-preset-error.types.js'

export class AgentPresetError extends Error {
  readonly code: TAgentPresetErrorCode
  readonly details: TAgentPresetErrorDetails

  constructor(code: TAgentPresetErrorCode, message: string, details: TAgentPresetErrorDetails) {
    super(message)
    this.name = 'AgentPresetError'
    this.code = code
    this.details = details
  }
}

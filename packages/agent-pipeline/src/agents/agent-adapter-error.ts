import type { TAgentAdapterErrorCode, TAgentAdapterErrorDetails } from './agent-adapter.types.js'

export class AgentAdapterError extends Error {
  readonly code: TAgentAdapterErrorCode
  readonly details: TAgentAdapterErrorDetails

  constructor(code: TAgentAdapterErrorCode, message: string, details: TAgentAdapterErrorDetails) {
    super(message)
    this.name = 'AgentAdapterError'
    this.code = code
    this.details = details
  }
}

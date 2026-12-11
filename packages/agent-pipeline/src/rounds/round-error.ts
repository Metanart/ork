import type { TRoundErrorCode, TRoundErrorDetails } from './round.types.js'

export class RoundError extends Error {
  readonly code: TRoundErrorCode
  readonly details: TRoundErrorDetails

  constructor(code: TRoundErrorCode, message: string, details: TRoundErrorDetails) {
    super(message)
    this.name = 'RoundError'
    this.code = code
    this.details = details
  }
}

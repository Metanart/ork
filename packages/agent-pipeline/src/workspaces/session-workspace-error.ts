import type { TSessionWorkspaceErrorCode } from './session-workspace.types.js'

export class SessionWorkspaceError extends Error {
  readonly code: TSessionWorkspaceErrorCode

  constructor(code: TSessionWorkspaceErrorCode, message: string) {
    super(message)
    this.name = 'SessionWorkspaceError'
    this.code = code
  }
}

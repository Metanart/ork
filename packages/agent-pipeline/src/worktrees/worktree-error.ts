import type { TWorktreeErrorCode, TWorktreeErrorDetails } from './worktree.types.js'

export class WorktreeError extends Error {
  readonly code: TWorktreeErrorCode
  readonly details: TWorktreeErrorDetails

  constructor(code: TWorktreeErrorCode, message: string, details: TWorktreeErrorDetails) {
    super(message)
    this.name = 'WorktreeError'
    this.code = code
    this.details = details
  }
}

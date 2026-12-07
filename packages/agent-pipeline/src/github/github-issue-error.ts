import type { TGithubIssueErrorCode, TGithubIssueErrorDetails } from './github-issue.types.js'

export class GithubIssueError extends Error {
  readonly code: TGithubIssueErrorCode
  readonly details: TGithubIssueErrorDetails

  constructor(
    code: TGithubIssueErrorCode,
    message: string,
    details: TGithubIssueErrorDetails,
    options?: ErrorOptions
  ) {
    super(message, options)
    this.name = 'GithubIssueError'
    this.code = code
    this.details = details
  }
}

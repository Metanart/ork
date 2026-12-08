import type { TProjectRulesErrorCode, TProjectRulesErrorDetails } from './project-rule.types.js'

export class ProjectRulesError extends Error {
  readonly code: TProjectRulesErrorCode
  readonly details: TProjectRulesErrorDetails

  constructor(code: TProjectRulesErrorCode, message: string, details: TProjectRulesErrorDetails) {
    super(message)
    this.name = 'ProjectRulesError'
    this.code = code
    this.details = details
  }
}

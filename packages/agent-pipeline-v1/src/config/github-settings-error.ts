import type { TGithubSettingsErrorCode } from './read-github-settings.types.js'

export class GithubSettingsError extends Error {
  readonly code: TGithubSettingsErrorCode
  readonly details: Readonly<Record<string, string>>

  constructor(
    code: TGithubSettingsErrorCode,
    message: string,
    details: Readonly<Record<string, string>>
  ) {
    super(message)
    this.name = 'GithubSettingsError'
    this.code = code
    this.details = details
  }
}

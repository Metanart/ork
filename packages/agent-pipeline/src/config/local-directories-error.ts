import type { TLocalDirectoriesErrorCode } from './resolve-local-directories.types.js'

export class LocalDirectoriesError extends Error {
  readonly code: TLocalDirectoriesErrorCode
  readonly details: Readonly<Record<string, string>>

  constructor(
    code: TLocalDirectoriesErrorCode,
    message: string,
    details: Readonly<Record<string, string>>
  ) {
    super(message)
    this.name = 'LocalDirectoriesError'
    this.code = code
    this.details = details
  }
}

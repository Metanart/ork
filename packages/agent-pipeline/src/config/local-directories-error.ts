import type { TLocalDirectoriesErrorCode } from './resolve-local-directories.types.js'

export class LocalDirectoriesError extends Error {
  readonly code: TLocalDirectoriesErrorCode
  readonly startDirectory: string

  constructor(code: TLocalDirectoriesErrorCode, message: string, startDirectory: string) {
    super(message)
    this.name = 'LocalDirectoriesError'
    this.code = code
    this.startDirectory = startDirectory
  }
}

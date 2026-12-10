const MISSING_FILE_ERROR_CODES: readonly unknown[] = ['ENOENT', 'ENOTDIR']

export function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && MISSING_FILE_ERROR_CODES.includes(error.code)
}

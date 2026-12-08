const MISSING_PATH_ERROR_CODES: readonly unknown[] = ['ENOENT', 'ENOTDIR']

export function isMissingPathError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && MISSING_PATH_ERROR_CODES.includes(error.code)
}

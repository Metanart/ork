import { join } from 'node:path'

const VERDICT_FILE_NAME = 'verdict'

export function resolveSessionVerdictPath(sessionDirectory: string): string {
  return join(sessionDirectory, VERDICT_FILE_NAME)
}

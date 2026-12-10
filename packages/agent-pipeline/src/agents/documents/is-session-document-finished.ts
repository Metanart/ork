import { access } from 'node:fs/promises'

import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { isFileSystemError } from './is-file-system-error.js'
import { resolveFinishedDocumentMarkPath } from './session-document-paths.js'

export async function isSessionDocumentFinished(
  sessionDirectory: string,
  documentKind: TWrittenDocumentKind
): Promise<boolean> {
  try {
    await access(resolveFinishedDocumentMarkPath(sessionDirectory, documentKind))
    return true
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      return false
    }
    throw error
  }
}

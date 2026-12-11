import { readdir } from 'node:fs/promises'

import { isFileSystemError } from '../documents/is-file-system-error.js'

import { resolveGivenDocumentsDirectory } from './given-document-paths.js'

export async function readGivenDocumentNames(sessionDirectory: string): Promise<string[]> {
  try {
    const givenDocumentNames = await readdir(resolveGivenDocumentsDirectory(sessionDirectory))
    return givenDocumentNames.sort()
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      return []
    }
    throw error
  }
}

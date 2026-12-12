import { access, copyFile, mkdir } from 'node:fs/promises'
import { basename, join } from 'node:path'

import { AgentAdapterError } from '../agent-adapter-error.js'
import { isFileSystemError } from '../documents/is-file-system-error.js'

import { resolveGivenDocumentsDirectory } from './given-document-paths.js'
import type { TOpenGivenDocumentsOptions } from './given-documents.types.js'

function refuseTakenGivenDocumentNames(givenDocumentPaths: readonly string[]): void {
  const takenNames = new Set<string>()
  for (const givenDocumentPath of givenDocumentPaths) {
    const givenDocumentName = basename(givenDocumentPath)
    const comparedName = givenDocumentName.toLowerCase()
    if (takenNames.has(comparedName)) {
      throw new AgentAdapterError(
        'GIVEN_DOCUMENT_NAME_TAKEN',
        `Two given documents have the file name "${givenDocumentName}": "${givenDocumentPath}" is the second of them`,
        { givenDocumentPath }
      )
    }
    takenNames.add(comparedName)
  }
}

async function refuseMissingGivenDocument(givenDocumentPath: string): Promise<void> {
  try {
    await access(givenDocumentPath)
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      throw new AgentAdapterError(
        'GIVEN_DOCUMENT_MISSING',
        `The given document "${givenDocumentPath}" is not there`,
        { givenDocumentPath }
      )
    }
    throw error
  }
}

export async function openGivenDocuments({
  sessionDirectory,
  givenDocumentPaths
}: TOpenGivenDocumentsOptions): Promise<void> {
  refuseTakenGivenDocumentNames(givenDocumentPaths)
  await Promise.all(givenDocumentPaths.map(refuseMissingGivenDocument))
  const givenDocumentsDirectory = resolveGivenDocumentsDirectory(sessionDirectory)
  await mkdir(givenDocumentsDirectory, { recursive: true })
  await Promise.all(
    givenDocumentPaths.map((givenDocumentPath) =>
      copyFile(givenDocumentPath, join(givenDocumentsDirectory, basename(givenDocumentPath)))
    )
  )
}

import { mkdir, writeFile } from 'node:fs/promises'

import { isFileSystemError } from './is-file-system-error.js'
import {
  resolveDocumentFilePath,
  resolveDocumentsDirectory,
  resolveFinishedDocumentsDirectory
} from './session-document-paths.js'
import type { TOpenSessionDocumentsOptions } from './session-documents.types.js'

async function writeNewDocument(documentFilePath: string, template: string): Promise<void> {
  try {
    await writeFile(documentFilePath, template, { flag: 'wx' })
  } catch (error) {
    if (!isFileSystemError(error, 'EEXIST')) {
      throw error
    }
  }
}

export async function openSessionDocuments({
  sessionDirectory,
  writtenDocumentKinds,
  documentKindPresetByKind
}: TOpenSessionDocumentsOptions): Promise<void> {
  await mkdir(resolveDocumentsDirectory(sessionDirectory), { recursive: true })
  await mkdir(resolveFinishedDocumentsDirectory(sessionDirectory), { recursive: true })
  await Promise.all(
    writtenDocumentKinds.map((documentKind) =>
      writeNewDocument(
        resolveDocumentFilePath(sessionDirectory, documentKind),
        documentKindPresetByKind[documentKind].template
      )
    )
  )
}

import { join } from 'node:path'

import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

export const DOCUMENTS_MOUNT_PATH = '/documents'

const DOCUMENTS_DIRECTORY_NAME = 'documents'
const FINISHED_DOCUMENTS_DIRECTORY_NAME = 'finished-documents'
const DOCUMENT_FILE_EXTENSION = '.md'

export function formatDocumentFileName(documentKind: TWrittenDocumentKind): string {
  return documentKind + DOCUMENT_FILE_EXTENSION
}

export function formatDocumentMountPath(documentKind: TWrittenDocumentKind): string {
  return DOCUMENTS_MOUNT_PATH + '/' + formatDocumentFileName(documentKind)
}

export function resolveDocumentsDirectory(sessionDirectory: string): string {
  return join(sessionDirectory, DOCUMENTS_DIRECTORY_NAME)
}

export function resolveFinishedDocumentsDirectory(sessionDirectory: string): string {
  return join(sessionDirectory, FINISHED_DOCUMENTS_DIRECTORY_NAME)
}

export function resolveDocumentFilePath(
  sessionDirectory: string,
  documentKind: TWrittenDocumentKind
): string {
  return join(resolveDocumentsDirectory(sessionDirectory), formatDocumentFileName(documentKind))
}

export function resolveFinishedDocumentMarkPath(
  sessionDirectory: string,
  documentKind: TWrittenDocumentKind
): string {
  return join(resolveFinishedDocumentsDirectory(sessionDirectory), documentKind)
}

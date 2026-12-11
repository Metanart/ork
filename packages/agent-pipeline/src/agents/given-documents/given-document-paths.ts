import { join } from 'node:path'

export const GIVEN_DOCUMENTS_MOUNT_PATH = '/given-documents'

const GIVEN_DOCUMENTS_DIRECTORY_NAME = 'given-documents'

export function resolveGivenDocumentsDirectory(sessionDirectory: string): string {
  return join(sessionDirectory, GIVEN_DOCUMENTS_DIRECTORY_NAME)
}

export function formatGivenDocumentMountPath(givenDocumentName: string): string {
  return GIVEN_DOCUMENTS_MOUNT_PATH + '/' + givenDocumentName
}

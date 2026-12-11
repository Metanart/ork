import { basename } from 'node:path'

import { formatGivenDocumentMountPath } from '../given-documents/given-document-paths.js'
import type { TGivenDocument } from '../given-documents/given-documents.types.js'

import type { TBuildSessionInstructionsOptions } from './agent-instructions.types.js'
import { joinInstructionParagraphs } from './join-instruction-paragraphs.js'

const LINE_SEPARATOR = '\n'
const GIVEN_DOCUMENTS_HEADER =
  'Documents given to you are files that you can read and cannot change:'

function formatGivenDocumentLine({ path, description }: TGivenDocument): string {
  return '- ' + formatGivenDocumentMountPath(basename(path)) + ': ' + description
}

function formatGivenDocumentInstructions(givenDocuments: readonly TGivenDocument[]): string {
  return [GIVEN_DOCUMENTS_HEADER, ...givenDocuments.map(formatGivenDocumentLine)].join(
    LINE_SEPARATOR
  )
}

export function buildSessionInstructions({
  givenDocuments,
  limitInstructions
}: TBuildSessionInstructionsOptions): string {
  return joinInstructionParagraphs([
    givenDocuments.length === 0 ? '' : formatGivenDocumentInstructions(givenDocuments),
    ...limitInstructions
  ])
}

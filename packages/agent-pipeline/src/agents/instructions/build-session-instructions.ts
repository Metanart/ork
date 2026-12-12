import { basename } from 'node:path'

import { formatGivenDocumentMountPath } from '../given-documents/given-document-paths.js'
import type { TGivenDocument } from '../given-documents/given-documents.types.js'

import type { TBuildSessionInstructionsOptions } from './agent-instructions.types.js'
import { joinInstructionParagraphs } from './join-instruction-paragraphs.js'

const LINE_SEPARATOR = '\n'

function formatGivenDocumentLine({ path, description }: TGivenDocument): string {
  return '- ' + formatGivenDocumentMountPath(basename(path)) + ': ' + description
}

function formatGivenDocumentInstructions(
  givenDocuments: readonly TGivenDocument[],
  givenDocumentInstructions: string | undefined
): string {
  return [
    ...(givenDocumentInstructions === undefined ? [] : [givenDocumentInstructions]),
    ...givenDocuments.map(formatGivenDocumentLine)
  ].join(LINE_SEPARATOR)
}

export function buildSessionInstructions({
  givenDocuments,
  givenDocumentInstructions,
  limitInstructions
}: TBuildSessionInstructionsOptions): string {
  return joinInstructionParagraphs([
    givenDocuments.length === 0
      ? ''
      : formatGivenDocumentInstructions(givenDocuments, givenDocumentInstructions),
    ...limitInstructions
  ])
}

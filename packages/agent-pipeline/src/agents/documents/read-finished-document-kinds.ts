import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { isSessionDocumentFinished } from './is-session-document-finished.js'
import type { TReadFinishedDocumentKindsOptions } from './session-documents.types.js'

export async function readFinishedDocumentKinds({
  sessionDirectory,
  writtenDocumentKinds
}: TReadFinishedDocumentKindsOptions): Promise<readonly TWrittenDocumentKind[]> {
  const finishedFlags = await Promise.all(
    writtenDocumentKinds.map((documentKind) =>
      isSessionDocumentFinished(sessionDirectory, documentKind)
    )
  )
  return writtenDocumentKinds.filter((_documentKind, index) => finishedFlags[index] === true)
}

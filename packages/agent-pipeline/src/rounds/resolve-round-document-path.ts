import { join } from 'node:path'

import type { TResolveRoundDocumentPathOptions } from './round.types.js'
import { RoundError } from './round-error.js'

export function resolveRoundDocumentPath({
  taskDirectory,
  round,
  role,
  documentKind
}: TResolveRoundDocumentPathOptions): string {
  const document = round.sessions
    .find((session) => session.role === role)
    ?.finishedDocuments.find((finishedDocument) => finishedDocument.kind === documentKind)
  if (document === undefined) {
    throw new RoundError(
      'ROUND_DOCUMENT_MISSING',
      `The round has no finished document "${documentKind}" of the ${role}`,
      { role, documentKind }
    )
  }
  return join(taskDirectory, document.path)
}

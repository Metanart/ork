import type { RequestContext } from '@mastra/core/request-context'

import { readFinishedDocumentPaths, readSessionVerdict } from '@/workspaces'

import { formatDocumentPath } from '../documents/format-document-path.js'

import type { TSessionOutcome, TSessionStatus } from './session-outcome.types.js'

const HANDOVER_PATH = formatDocumentPath('handover')

function readSessionStatus(finishedDocumentPaths: readonly string[]): TSessionStatus {
  if (finishedDocumentPaths.some((path) => path !== HANDOVER_PATH)) {
    return 'done'
  }
  return finishedDocumentPaths.includes(HANDOVER_PATH) ? 'handover' : 'unfinished'
}

export function readSessionOutcome(requestContext: RequestContext): TSessionOutcome {
  const finishedDocumentPaths = readFinishedDocumentPaths(requestContext)
  const verdict = readSessionVerdict(requestContext)
  return {
    status: readSessionStatus(finishedDocumentPaths),
    ...(verdict === undefined ? {} : { verdict }),
    finishedDocumentPaths
  }
}

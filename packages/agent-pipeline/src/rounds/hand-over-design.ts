import { resolveRoundDocumentPath } from './resolve-round-document-path.js'
import type { TRoundOutcome, TTaskRounds } from './round.types.js'
import { DESIGN_DOCUMENT_KIND } from './round-document-kinds.js'

const APPROVED_ROUND_OUTCOME: TRoundOutcome = 'approved'

export function handOverDesign(designTaskRounds: TTaskRounds): TTaskRounds | undefined {
  const lastRound = designTaskRounds.rounds.at(-1)
  if (lastRound === undefined || lastRound.outcome !== APPROVED_ROUND_OUTCOME) {
    return undefined
  }
  return {
    ...designTaskRounds,
    rounds: [],
    designPath: resolveRoundDocumentPath({
      taskDirectory: designTaskRounds.taskDirectory,
      round: lastRound,
      role: 'architect',
      documentKind: DESIGN_DOCUMENT_KIND
    })
  }
}

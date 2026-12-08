import type { TSessionVerdict } from '@/workspaces'

export type TSessionStatus = 'done' | 'handover' | 'unfinished'

export type TSessionOutcome = {
  readonly status: TSessionStatus
  readonly verdict?: TSessionVerdict
  readonly finishedDocumentPaths: readonly string[]
}

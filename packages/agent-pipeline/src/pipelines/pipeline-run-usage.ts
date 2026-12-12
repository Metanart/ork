import type { TPipelineRun, TPipelineSession } from './pipeline-run.types.js'

export function listPipelineSessions({ cycles }: TPipelineRun): TPipelineSession[] {
  return cycles.flatMap(({ rounds }) => rounds).flatMap(({ sessions }) => sessions)
}

export function countPipelineSessionTokens(sessions: readonly TPipelineSession[]): number {
  return sessions.reduce(
    (spentTokenCount, { totalTokenCount }) => spentTokenCount + totalTokenCount,
    0
  )
}

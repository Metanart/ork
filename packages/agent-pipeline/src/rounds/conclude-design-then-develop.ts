import { concludeTaskRounds } from './conclude-task-rounds.js'
import type { TConcludeDesignThenDevelopOptions, TDesignThenDevelopResult } from './round.types.js'

export function concludeDesignThenDevelop({
  designTaskRounds,
  developTaskRounds
}: TConcludeDesignThenDevelopOptions): TDesignThenDevelopResult {
  const { outcome, taskDirectory, workDirectory, branch } = concludeTaskRounds(
    developTaskRounds ?? designTaskRounds
  )
  return {
    outcome,
    taskDirectory,
    workDirectory,
    ...(branch === undefined ? {} : { branch }),
    designRounds: designTaskRounds.rounds,
    developRounds: developTaskRounds?.rounds ?? []
  }
}

import { describe, expect, it } from 'vitest'

import { concludeDesignThenDevelop } from './conclude-design-then-develop.js'
import type { TRound, TTaskRounds } from './round.types.js'

const TASK_DIRECTORY = 'the-folder-of-the-task'
const WORK_DIRECTORY = 'the-work-folder-of-the-task'
const TASK_BRANCH = 'pipeline/parse-duration'
const ROUND_WITH_CHANGES_REQUIRED: TRound = { outcome: 'changes-required', sessions: [] }
const APPROVED_ROUND: TRound = { outcome: 'approved', sessions: [] }

function createTaskRounds(rounds: TRound[]): TTaskRounds {
  return {
    taskId: 'parse-duration',
    task: 'Add the function parseDuration to the work folder.',
    taskDirectory: TASK_DIRECTORY,
    workDirectory: WORK_DIRECTORY,
    rounds
  }
}

describe('concludeDesignThenDevelop', () => {
  it('ends with the outcome of the development when the development ran', () => {
    const result = concludeDesignThenDevelop({
      designTaskRounds: createTaskRounds([APPROVED_ROUND]),
      developTaskRounds: createTaskRounds([ROUND_WITH_CHANGES_REQUIRED])
    })

    expect(result.outcome).toBe('changes-required')
  })

  it('ends with the outcome of the design when the development did not run', () => {
    const result = concludeDesignThenDevelop({
      designTaskRounds: createTaskRounds([ROUND_WITH_CHANGES_REQUIRED])
    })

    expect(result.outcome).toBe('changes-required')
  })

  it('names the folders of the task and keeps the rounds of the design and of the development apart', () => {
    const result = concludeDesignThenDevelop({
      designTaskRounds: createTaskRounds([ROUND_WITH_CHANGES_REQUIRED, APPROVED_ROUND]),
      developTaskRounds: createTaskRounds([APPROVED_ROUND])
    })

    expect(result).toStrictEqual({
      outcome: 'approved',
      taskDirectory: TASK_DIRECTORY,
      workDirectory: WORK_DIRECTORY,
      designRounds: [ROUND_WITH_CHANGES_REQUIRED, APPROVED_ROUND],
      developRounds: [APPROVED_ROUND]
    })
  })

  it('names no round of the development when the development did not run', () => {
    const result = concludeDesignThenDevelop({
      designTaskRounds: createTaskRounds([ROUND_WITH_CHANGES_REQUIRED])
    })

    expect(result.developRounds).toEqual([])
  })

  it('names the branch of a task that has one', () => {
    const result = concludeDesignThenDevelop({
      designTaskRounds: { ...createTaskRounds([APPROVED_ROUND]), branch: TASK_BRANCH },
      developTaskRounds: { ...createTaskRounds([APPROVED_ROUND]), branch: TASK_BRANCH }
    })

    expect(result.branch).toBe(TASK_BRANCH)
  })
})

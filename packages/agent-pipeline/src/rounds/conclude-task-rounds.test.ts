import { describe, expect, it } from 'vitest'

import { concludeTaskRounds } from './conclude-task-rounds.js'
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

describe('concludeTaskRounds', () => {
  it('ends with the outcome of the last round', () => {
    const result = concludeTaskRounds(
      createTaskRounds([ROUND_WITH_CHANGES_REQUIRED, APPROVED_ROUND])
    )

    expect(result.outcome).toBe('approved')
  })

  it('names the folder of the task, its work folder and its rounds without the task itself', () => {
    const result = concludeTaskRounds(
      createTaskRounds([ROUND_WITH_CHANGES_REQUIRED, APPROVED_ROUND])
    )

    expect(result).toStrictEqual({
      outcome: 'approved',
      taskDirectory: TASK_DIRECTORY,
      workDirectory: WORK_DIRECTORY,
      rounds: [ROUND_WITH_CHANGES_REQUIRED, APPROVED_ROUND]
    })
  })

  it('names the branch of a task that has one', () => {
    const result = concludeTaskRounds({
      ...createTaskRounds([APPROVED_ROUND]),
      branch: TASK_BRANCH
    })

    expect(result.branch).toBe(TASK_BRANCH)
  })

  it('ends not finished when there was no round', () => {
    expect(concludeTaskRounds(createTaskRounds([])).outcome).toBe('not-finished')
  })
})

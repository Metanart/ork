import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { handOverDesign } from './hand-over-design.js'
import type { TRound, TRoundOutcome, TRoundSession, TTaskRounds } from './round.types.js'

const TASK_DIRECTORY = 'the-folder-of-the-task'
const WORK_DIRECTORY = 'the-work-folder-of-the-task'
const TASK_BRANCH = 'pipeline/parse-duration'

function createArchitectSession(sessionPath: string): TRoundSession {
  return {
    role: 'architect',
    sessionPath,
    endReason: 'agent-ended',
    finishedDocuments: [{ kind: 'design', path: sessionPath + '/documents/design.md' }],
    verdict: null,
    agentStepCount: 3,
    inputTokenCount: 0,
    outputTokenCount: 0,
    cachedInputTokenCount: 0,
    totalTokenCount: 0
  }
}

function createDesignRound(outcome: TRoundOutcome, architectSessionPath: string): TRound {
  return { outcome, sessions: [createArchitectSession(architectSessionPath)] }
}

function createTaskRounds(rounds: TRound[]): TTaskRounds {
  return {
    taskId: 'parse-duration',
    task: 'Add the function parseDuration to the work folder.',
    taskDirectory: TASK_DIRECTORY,
    workDirectory: WORK_DIRECTORY,
    rounds
  }
}

describe('handOverDesign', () => {
  it('hands over the design of the last round, which the reviewer approved', () => {
    const developTaskRounds = handOverDesign(
      createTaskRounds([
        createDesignRound('changes-required', 'sessions/001-architect'),
        createDesignRound('approved', 'sessions/003-architect')
      ])
    )

    expect(developTaskRounds?.designPath).toBe(
      join(TASK_DIRECTORY, 'sessions/003-architect/documents/design.md')
    )
  })

  it('opens the development of the same task with no rounds and the approved design', () => {
    const developTaskRounds = handOverDesign({
      ...createTaskRounds([createDesignRound('approved', 'sessions/001-architect')]),
      branch: TASK_BRANCH
    })

    expect(developTaskRounds).toStrictEqual({
      taskId: 'parse-duration',
      task: 'Add the function parseDuration to the work folder.',
      taskDirectory: TASK_DIRECTORY,
      workDirectory: WORK_DIRECTORY,
      branch: TASK_BRANCH,
      rounds: [],
      designPath: join(TASK_DIRECTORY, 'sessions/001-architect/documents/design.md')
    })
  })

  it('hands nothing over when the reviewer required changes in the last round', () => {
    expect(
      handOverDesign(
        createTaskRounds([createDesignRound('changes-required', 'sessions/001-architect')])
      )
    ).toBeUndefined()
  })

  it('hands nothing over when the last round was not finished', () => {
    expect(
      handOverDesign(
        createTaskRounds([createDesignRound('not-finished', 'sessions/001-architect')])
      )
    ).toBeUndefined()
  })

  it('hands nothing over when there was no round', () => {
    expect(handOverDesign(createTaskRounds([]))).toBeUndefined()
  })

  it('refuses an approved round in which the architect finished no design', () => {
    expect(() => handOverDesign(createTaskRounds([{ outcome: 'approved', sessions: [] }]))).toThrow(
      expect.objectContaining({
        code: 'ROUND_DOCUMENT_MISSING',
        details: { role: 'architect', documentKind: 'design' }
      })
    )
  })
})

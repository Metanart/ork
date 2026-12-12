import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { concludePipelineRun } from './conclude-pipeline-run.js'
import type {
  TPipelineRound,
  TPipelineRun,
  TPipelineRunResult,
  TPipelineSession
} from './pipeline-run.types.js'

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  branch: 'pipeline/parse-duration',
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: '2026-12-12T09:00:00.000Z',
  cycles: []
}

const WORK_SESSION: TPipelineSession = {
  stepKind: 'work',
  agentPresetName: 'developer',
  sessionPath: 'sessions/001-developer',
  endReason: 'agent-ended',
  finishedDocuments: [{ kind: 'report', path: 'sessions/001-developer/documents/report.md' }],
  verdict: null,
  agentStepCount: 3,
  inputTokenCount: 30,
  outputTokenCount: 10,
  cachedInputTokenCount: 0,
  totalTokenCount: 40
}

const REVIEW_SESSION: TPipelineSession = {
  ...WORK_SESSION,
  stepKind: 'review',
  agentPresetName: 'reviewer',
  sessionPath: 'sessions/002-reviewer',
  finishedDocuments: [{ kind: 'findings', path: 'sessions/002-reviewer/documents/findings.md' }],
  verdict: 'approved'
}

const APPROVED_ROUND: TPipelineRound = {
  outcome: 'approved',
  sessions: [WORK_SESSION, REVIEW_SESSION]
}

const CHANGES_REQUIRED_ROUND: TPipelineRound = {
  outcome: 'changes-required',
  sessions: [WORK_SESSION, { ...REVIEW_SESSION, verdict: 'changes-required' }]
}

function concludeDevelopCycle(developRounds: readonly TPipelineRound[]): TPipelineRunResult {
  return concludePipelineRun({
    ...PIPELINE_RUN,
    cycles: [
      { name: 'design', rounds: [APPROVED_ROUND] },
      { name: 'develop', rounds: [...developRounds] }
    ]
  })
}

describe('concludePipelineRun', () => {
  it('concludes with the outcome of the last round of the last cycle', () => {
    const cycles = [
      { name: 'design', rounds: [APPROVED_ROUND] },
      { name: 'develop', rounds: [APPROVED_ROUND, CHANGES_REQUIRED_ROUND] }
    ]

    const result = concludePipelineRun({ ...PIPELINE_RUN, cycles })

    expect(result).toEqual({
      outcome: 'changes-required',
      end: { type: 'stop', scope: 'cycle', cycleName: 'develop', limit: 'round-count' },
      workDirectory: resolve('work'),
      branch: 'pipeline/parse-duration',
      taskDirectory: resolve('tasks', 'parse-duration'),
      cycles
    })
  })

  it('concludes as not finished when the last cycle ran no round', () => {
    const result = concludePipelineRun({
      ...PIPELINE_RUN,
      cycles: [{ name: 'design', rounds: [] }]
    })

    expect(result.outcome).toBe('not-finished')
  })

  it('ends with a finish when the last round of the last cycle was approved', () => {
    const result = concludeDevelopCycle([CHANGES_REQUIRED_ROUND, APPROVED_ROUND])

    expect(result.end).toEqual({ type: 'finish' })
  })

  it('ends with the stop that a limit of the pipeline recorded in the run after an approved round', () => {
    const result = concludePipelineRun({
      ...PIPELINE_RUN,
      cycles: [{ name: 'design', rounds: [APPROVED_ROUND] }],
      stop: { scope: 'pipeline', limit: 'pipeline-step-count' }
    })

    expect(result.end).toEqual({ type: 'stop', scope: 'pipeline', limit: 'pipeline-step-count' })
  })

  it('ends with a stop by the round count of the last cycle when its last round required changes', () => {
    const result = concludeDevelopCycle([CHANGES_REQUIRED_ROUND, CHANGES_REQUIRED_ROUND])

    expect(result.end).toEqual({
      type: 'stop',
      scope: 'cycle',
      cycleName: 'develop',
      limit: 'round-count'
    })
  })

  it('ends with a stop by the step count of a session that its step limit ended', () => {
    const result = concludeDevelopCycle([
      { outcome: 'not-finished', sessions: [{ ...WORK_SESSION, endReason: 'agent-step-limit' }] }
    ])

    expect(result.end).toEqual({
      type: 'stop',
      scope: 'agent-session',
      cycleName: 'develop',
      stepKind: 'work',
      limit: 'agent-step-count'
    })
  })

  it('ends with a stop by the count of same steps in a row of a session that they ended', () => {
    const result = concludeDevelopCycle([
      {
        outcome: 'not-finished',
        sessions: [
          WORK_SESSION,
          { ...REVIEW_SESSION, endReason: 'repeated-agent-step-limit', verdict: null }
        ]
      }
    ])

    expect(result.end).toEqual({
      type: 'stop',
      scope: 'agent-session',
      cycleName: 'develop',
      stepKind: 'review',
      limit: 'repeated-agent-step-count'
    })
  })

  it('ends with a stop by the token count of the pipeline when the token allowance ended the last session', () => {
    const result = concludeDevelopCycle([
      {
        outcome: 'not-finished',
        sessions: [WORK_SESSION, { ...REVIEW_SESSION, endReason: 'token-allowance', verdict: null }]
      }
    ])

    expect(result.end).toEqual({ type: 'stop', scope: 'pipeline', limit: 'token-count' })
  })

  it('ends with a stop by the duration of the pipeline when the deadline ended the last session', () => {
    const result = concludeDevelopCycle([
      {
        outcome: 'not-finished',
        sessions: [WORK_SESSION, { ...REVIEW_SESSION, endReason: 'deadline', verdict: null }]
      }
    ])

    expect(result.end).toEqual({ type: 'stop', scope: 'pipeline', limit: 'duration' })
  })

  it('ends incomplete with the last session when its agent ended it without its result', () => {
    const result = concludeDevelopCycle([
      { outcome: 'not-finished', sessions: [WORK_SESSION, { ...REVIEW_SESSION, verdict: null }] }
    ])

    expect(result.end).toEqual({
      type: 'incomplete-end',
      scope: 'agent-session',
      cycleName: 'develop',
      stepKind: 'review'
    })
  })

  it('ends the pipeline incomplete when its last cycle ran no round', () => {
    const result = concludePipelineRun({
      ...PIPELINE_RUN,
      cycles: [{ name: 'design', rounds: [] }]
    })

    expect(result.end).toEqual({ type: 'incomplete-end', scope: 'pipeline' })
  })
})

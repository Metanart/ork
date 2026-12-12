import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { buildPipelinePreset, type TPipelineCyclePreset } from '@metanart/agent-pipeline-builder'

import { createScriptedPipelineAgents } from '@/test-fixtures'

import type { TPipelineRound, TPipelineRoundOutcome, TPipelineRun } from './pipeline-run.types.js'
import { shouldRepeatPipelineRound } from './should-repeat-pipeline-round.js'

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: '2026-12-12T09:00:00.000Z',
  cycles: []
}

const { agentPresetByName } = createScriptedPipelineAgents()

function buildDevelopCyclePreset(roundCountLimit: number | null): TPipelineCyclePreset {
  const [developCyclePreset] = buildPipelinePreset(
    {
      cycles: [
        {
          name: 'develop',
          limits: { 'round-count': roundCountLimit },
          round: {
            steps: {
              work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
              review: { agentPresetName: 'reviewer' }
            }
          }
        }
      ]
    },
    agentPresetByName
  ).cycles
  if (developCyclePreset === undefined) {
    throw new Error('The pipeline preset of the test has no cycle')
  }
  return developCyclePreset
}

function runDevelopCycle(outcomes: readonly TPipelineRoundOutcome[]): TPipelineRun {
  const rounds: TPipelineRound[] = outcomes.map((outcome) => ({ outcome, sessions: [] }))
  return { ...PIPELINE_RUN, cycles: [{ name: 'develop', rounds }] }
}

describe('shouldRepeatPipelineRound', () => {
  it('repeats a round that required changes while the cycle has rounds left', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle(['changes-required']),
      cyclePreset: buildDevelopCyclePreset(3)
    })

    expect(isRepeated).toBe(true)
  })

  it('repeats a round that required changes when the cycle has one round left', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle(['changes-required', 'changes-required']),
      cyclePreset: buildDevelopCyclePreset(3)
    })

    expect(isRepeated).toBe(true)
  })

  it('repeats no round when the rounds of the cycle reached its round count limit', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle(['changes-required', 'changes-required']),
      cyclePreset: buildDevelopCyclePreset(2)
    })

    expect(isRepeated).toBe(false)
  })

  it('repeats no round that was approved', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle(['approved']),
      cyclePreset: buildDevelopCyclePreset(3)
    })

    expect(isRepeated).toBe(false)
  })

  it('repeats a round after each verdict that the cycle preset names for a next round', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle(['approved']),
      cyclePreset: { ...buildDevelopCyclePreset(3), nextRoundVerdicts: ['approved'] }
    })

    expect(isRepeated).toBe(true)
  })

  it('repeats no round that did not finish', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle(['not-finished']),
      cyclePreset: buildDevelopCyclePreset(3)
    })

    expect(isRepeated).toBe(false)
  })

  it('repeats no round that required changes in a run that a limit of the pipeline stopped', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: {
        ...runDevelopCycle(['changes-required']),
        stop: { scope: 'pipeline', limit: 'pipeline-step-count' }
      },
      cyclePreset: buildDevelopCyclePreset(3)
    })

    expect(isRepeated).toBe(false)
  })

  it('repeats no round in a cycle that ran no round', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle([]),
      cyclePreset: buildDevelopCyclePreset(3)
    })

    expect(isRepeated).toBe(false)
  })

  it('repeats a round that required changes in a cycle with the round count limit switched off', () => {
    const isRepeated = shouldRepeatPipelineRound({
      pipelineRun: runDevelopCycle([
        'changes-required',
        'changes-required',
        'changes-required',
        'changes-required'
      ]),
      cyclePreset: buildDevelopCyclePreset(null)
    })

    expect(isRepeated).toBe(true)
  })

  it('refuses a cycle that the run has not started', () => {
    expect(() =>
      shouldRepeatPipelineRound({
        pipelineRun: PIPELINE_RUN,
        cyclePreset: buildDevelopCyclePreset(3)
      })
    ).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_CYCLE_NOT_STARTED',
        details: { cycleName: 'develop' }
      })
    )
  })
})

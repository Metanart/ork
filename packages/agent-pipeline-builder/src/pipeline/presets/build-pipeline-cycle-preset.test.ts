import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import type { TPipelineRoundPresetDefinition } from './pipeline-presets.types.js'

const AGENT_PRESET_BY_NAME = {
  developer: buildAgentPreset({ role: 'developer' }),
  reviewer: buildAgentPreset({ role: 'reviewer' })
}

const DEVELOP_ROUND_DEFINITION = {
  steps: {
    work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
    review: { agentPresetName: 'reviewer' }
  }
} as const satisfies TPipelineRoundPresetDefinition

describe('buildPipelinePreset', () => {
  it('builds the setting of every limit of a cycle from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            limits: {
              duration: 3_600_000,
              'token-count': 2_000_000,
              cost: 10_000_000,
              'round-count': 2
            },
            round: DEVELOP_ROUND_DEFINITION
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits)).toStrictEqual([
      {
        duration: { maximum: 3_600_000, unit: 'millisecond', stopEffect: 'end-after-agent-step' },
        'token-count': { maximum: 2_000_000, unit: 'token', stopEffect: 'end-after-agent-step' },
        cost: { maximum: 10_000_000, unit: 'microdollar', stopEffect: 'end-after-agent-step' },
        'round-count': { maximum: 2, unit: 'count', stopEffect: 'end-after-round' }
      }
    ])
  })

  it('limits a cycle to three rounds by default and lets the running round finish', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [{ name: 'develop', round: DEVELOP_ROUND_DEFINITION }] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits['round-count'])
    ).toStrictEqual([{ maximum: 3, unit: 'count', stopEffect: 'end-after-round' }])
  })

  it('keeps the time, token and cost limits of a cycle switched off by default', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [{ name: 'develop', round: DEVELOP_ROUND_DEFINITION }] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ limits }) => [
        limits.duration,
        limits['token-count'],
        limits.cost
      ])
    ).toStrictEqual([[null, null, null]])
  })

  it('switches off the round limit of a cycle that the definition sets to null', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          { name: 'develop', limits: { 'round-count': null }, round: DEVELOP_ROUND_DEFINITION }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits['round-count'])
    ).toStrictEqual([null])
  })

  it('uses the stop effect that the definition gives a limit of a cycle instead of the default one', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            limits: { cost: 10_000_000 },
            limitStopEffects: { cost: 'end-after-round' },
            round: DEVELOP_ROUND_DEFINITION
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits.cost)).toStrictEqual([
      { maximum: 10_000_000, unit: 'microdollar', stopEffect: 'end-after-round' }
    ])
  })

  it('keeps a limit of a cycle switched off when the definition gives it only a stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            limitStopEffects: { duration: 'end-after-round' },
            round: DEVELOP_ROUND_DEFINITION
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits.duration)).toStrictEqual([
      null
    ])
  })

  it('builds the limits of each cycle from its own definition', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          { name: 'develop', limits: { 'round-count': 1 }, round: DEVELOP_ROUND_DEFINITION },
          { name: 'refine', round: DEVELOP_ROUND_DEFINITION }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits['round-count']?.maximum)
    ).toStrictEqual([1, 3])
  })

  it('runs another round of a cycle after a review that requires changes', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [{ name: 'develop', round: DEVELOP_ROUND_DEFINITION }] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.nextRoundVerdicts)).toStrictEqual(
      [['changes-required']]
    )
  })
})

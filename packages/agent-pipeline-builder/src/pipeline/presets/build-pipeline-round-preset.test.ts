import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import type { TPipelineRoundPresetDefinition } from './pipeline-presets.types.js'

const AGENT_PRESET_BY_NAME = {
  developer: buildAgentPreset({ role: 'developer' }),
  reviewer: buildAgentPreset({ role: 'reviewer' })
}

const DEVELOP_STEP_DEFINITIONS = {
  work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
  review: { agentPresetName: 'reviewer' }
} as const satisfies TPipelineRoundPresetDefinition['steps']

describe('buildPipelinePreset', () => {
  it('builds the setting of every limit of a round from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              limits: { duration: 1_800_000, 'token-count': 1_000_000, cost: 5_000_000 },
              steps: DEVELOP_STEP_DEFINITIONS
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.limits)).toStrictEqual([
      {
        duration: { maximum: 1_800_000, unit: 'millisecond', stopEffect: 'end-after-agent-step' },
        'token-count': { maximum: 1_000_000, unit: 'token', stopEffect: 'end-after-agent-step' },
        cost: { maximum: 5_000_000, unit: 'microdollar', stopEffect: 'end-after-agent-step' }
      }
    ])
  })

  it('keeps every limit of a round switched off when the definition does not set it', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [{ name: 'develop', round: { steps: DEVELOP_STEP_DEFINITIONS } }] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.limits)).toStrictEqual([
      { duration: null, 'token-count': null, cost: null }
    ])
  })

  it('uses the stop effect that the definition gives a limit of a round instead of the default one', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              limits: { duration: 1_800_000 },
              limitStopEffects: { duration: 'end-after-pipeline-step' },
              steps: DEVELOP_STEP_DEFINITIONS
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.limits.duration)
    ).toStrictEqual([
      { maximum: 1_800_000, unit: 'millisecond', stopEffect: 'end-after-pipeline-step' }
    ])
  })

  it('keeps a limit of a round switched off when the definition gives it only a stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              limitStopEffects: { cost: 'end-after-pipeline-step' },
              steps: DEVELOP_STEP_DEFINITIONS
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.limits.cost)).toStrictEqual(
      [null]
    )
  })
})

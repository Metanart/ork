import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import type {
  TPipelineReviewStepPresetDefinition,
  TPipelineWorkStepPresetDefinition
} from './pipeline-presets.types.js'

const AGENT_PRESET_BY_NAME = {
  developer: buildAgentPreset({ role: 'developer' }),
  reviewer: buildAgentPreset({ role: 'reviewer' })
}

const WORK_STEP_DEFINITION = {
  agentPresetName: 'developer',
  resultDocumentKind: 'report'
} as const satisfies TPipelineWorkStepPresetDefinition

const REVIEW_STEP_DEFINITION = {
  agentPresetName: 'reviewer'
} as const satisfies TPipelineReviewStepPresetDefinition

describe('buildPipelinePreset', () => {
  it('builds the setting of every limit of a step from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: {
                  ...WORK_STEP_DEFINITION,
                  limits: {
                    duration: 600_000,
                    'token-count': 500_000,
                    cost: 2_000_000,
                    'agent-session-count': 2
                  }
                },
                review: REVIEW_STEP_DEFINITION
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.limits)
    ).toStrictEqual([
      {
        duration: { maximum: 600_000, unit: 'millisecond', stopEffect: 'end-after-agent-step' },
        'token-count': { maximum: 500_000, unit: 'token', stopEffect: 'end-after-agent-step' },
        cost: { maximum: 2_000_000, unit: 'microdollar', stopEffect: 'end-after-agent-step' },
        'agent-session-count': { maximum: 2, unit: 'count', stopEffect: 'end-after-agent-session' }
      }
    ])
  })

  it('keeps every limit of a step switched off when the definition does not set it', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: { steps: { work: WORK_STEP_DEFINITION, review: REVIEW_STEP_DEFINITION } }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) => [steps.work.limits, steps.review.limits])
    ).toStrictEqual([
      [
        { duration: null, 'token-count': null, cost: null, 'agent-session-count': null },
        { duration: null, 'token-count': null, cost: null, 'agent-session-count': null }
      ]
    ])
  })

  it('uses the stop effect that the definition gives a limit of a step instead of the default one', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: {
                  ...WORK_STEP_DEFINITION,
                  limits: { cost: 2_000_000 },
                  limitStopEffects: { cost: 'end-after-agent-session' }
                },
                review: REVIEW_STEP_DEFINITION
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.limits.cost)
    ).toStrictEqual([
      { maximum: 2_000_000, unit: 'microdollar', stopEffect: 'end-after-agent-session' }
    ])
  })

  it('keeps a limit of a step switched off when the definition gives it only a stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: {
                  ...WORK_STEP_DEFINITION,
                  limitStopEffects: { duration: 'end-after-agent-session' }
                },
                review: REVIEW_STEP_DEFINITION
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.limits.duration)
    ).toStrictEqual([null])
  })

  it('builds the limits of each step of a round from its own definition', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: { ...WORK_STEP_DEFINITION, limits: { cost: 5_000_000 } },
                review: { ...REVIEW_STEP_DEFINITION, limits: { cost: 2_000_000 } }
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) => [
        steps.work.limits.cost?.maximum,
        steps.review.limits.cost?.maximum
      ])
    ).toStrictEqual([[5_000_000, 2_000_000]])
  })
})

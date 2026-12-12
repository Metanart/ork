import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'
import { DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS } from '../scopes/cycle/limits/pipeline-cycle-limit-instructions.js'
import { DEFAULT_PIPELINE_LIMIT_INSTRUCTIONS } from '../scopes/pipeline/limits/pipeline-limit-instructions.js'
import { DEFAULT_PIPELINE_ROUND_LIMIT_INSTRUCTIONS } from '../scopes/round/limits/pipeline-round-limit-instructions.js'
import { PIPELINE_GIVEN_DOCUMENT_INSTRUCTIONS } from '../scopes/step/documents/pipeline-given-document-descriptions.js'
import { DEFAULT_PIPELINE_STEP_LIMIT_INSTRUCTIONS } from '../scopes/step/limits/pipeline-step-limit-instructions.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import type {
  TPipelineCyclePresetDefinition,
  TPipelineReviewStepPresetDefinition,
  TPipelineWorkStepPresetDefinition
} from './pipeline-presets.types.js'

const AGENT_PRESET_BY_NAME = {
  architect: buildAgentPreset({ role: 'architect' }),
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

const DESIGN_CYCLE_DEFINITION = {
  name: 'design',
  round: {
    steps: {
      work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
      review: REVIEW_STEP_DEFINITION
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

const DEVELOP_CYCLE_DEFINITION = {
  name: 'develop',
  round: { steps: { work: WORK_STEP_DEFINITION, review: REVIEW_STEP_DEFINITION } }
} as const satisfies TPipelineCyclePresetDefinition

const DEVELOP_AFTER_DESIGN_CYCLE_DEFINITION = {
  ...DEVELOP_CYCLE_DEFINITION,
  givenDocuments: [{ cycleName: 'design', stepKind: 'work' }]
} as const satisfies TPipelineCyclePresetDefinition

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

  it('tells a work session to work on the task in the first round and to fix each problem that the previous review found in a later round', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.sessionTask)
    ).toStrictEqual([
      {
        firstRound:
          'Read the given documents and work on the task. Finish your report when the work is done.',
        laterRound:
          'The review of the previous round found problems in the work. Read the given documents and fix each problem. Finish your report when the work is done.'
      }
    ])
  })

  it('tells a work session of a cycle that is given results of earlier cycles to do the work according to them', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DESIGN_CYCLE_DEFINITION, DEVELOP_AFTER_DESIGN_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.at(-1)?.round.steps.work.sessionTask).toStrictEqual({
      firstRound:
        'Read the given documents and work on the task. Do the work according to the given documents of the earlier cycles. Finish your report when the work is done.',
      laterRound:
        'The review of the previous round found problems in the work. Read the given documents and fix each problem. Do the work according to the given documents of the earlier cycles. Finish your report when the work is done.'
    })
  })

  it('names the result document of the work step in the task of its session', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DESIGN_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.sessionTask)
    ).toStrictEqual([
      {
        firstRound:
          'Read the given documents and work on the task. Finish your design when the work is done.',
        laterRound:
          'The review of the previous round found problems in the work. Read the given documents and fix each problem. Finish your design when the work is done.'
      }
    ])
  })

  it('tells a review session to review the work of its round and, in a later round, to check each finding of the previous round', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.review.sessionTask)
    ).toStrictEqual([
      {
        firstRound:
          'Read the given documents and review the work of this round against the task. Finish your findings and submit your verdict when the review is done.',
        laterRound:
          'Read the given documents and review the work of this round against the task. Check that each finding of the previous round is resolved. Finish your findings and submit your verdict when the review is done.'
      }
    ])
  })

  it('tells a review session of a cycle that is given results of earlier cycles to check that the work follows them', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DESIGN_CYCLE_DEFINITION, DEVELOP_AFTER_DESIGN_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.at(-1)?.round.steps.review.sessionTask).toStrictEqual({
      firstRound:
        'Read the given documents and review the work of this round against the task. Check that the work follows the given documents of the earlier cycles. Finish your findings and submit your verdict when the review is done.',
      laterRound:
        'Read the given documents and review the work of this round against the task. Check that the work follows the given documents of the earlier cycles. Check that each finding of the previous round is resolved. Finish your findings and submit your verdict when the review is done.'
    })
  })

  it('uses the session tasks that the definition of a step gives instead of the default ones', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: WORK_STEP_DEFINITION,
                review: {
                  ...REVIEW_STEP_DEFINITION,
                  sessionTask: {
                    firstRound: 'Review the work against the task and run its tests.',
                    laterRound: 'Check that the work resolves each finding of the previous round.'
                  }
                }
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.review.sessionTask)
    ).toStrictEqual([
      {
        firstRound: 'Review the work against the task and run its tests.',
        laterRound: 'Check that the work resolves each finding of the previous round.'
      }
    ])
  })

  it('keeps the default session task of the rounds that the definition of a step gives no text for', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: {
                  ...WORK_STEP_DEFINITION,
                  sessionTask: { firstRound: 'Read the task and do it test-first.' }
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
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.sessionTask)
    ).toStrictEqual([
      {
        firstRound: 'Read the task and do it test-first.',
        laterRound:
          'The review of the previous round found problems in the work. Read the given documents and fix each problem. Finish your report when the work is done.'
      }
    ])
  })

  it('gives the sessions of a step the instructions of the switched on limits of the pipeline, its cycle, its round and the step, in this order', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        limits: { 'agent-session-count': 12, duration: 7_200_000 },
        cycles: [
          {
            ...DEVELOP_CYCLE_DEFINITION,
            limits: { cost: 10_000_000 },
            round: {
              limits: { 'token-count': 1_000_000 },
              steps: {
                work: { ...WORK_STEP_DEFINITION, limits: { 'agent-session-count': 2 } },
                review: REVIEW_STEP_DEFINITION
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.limitInstructions)
    ).toStrictEqual([
      [
        DEFAULT_PIPELINE_LIMIT_INSTRUCTIONS.duration,
        DEFAULT_PIPELINE_LIMIT_INSTRUCTIONS['agent-session-count'],
        DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS.cost,
        DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS['round-count'],
        DEFAULT_PIPELINE_ROUND_LIMIT_INSTRUCTIONS['token-count'],
        DEFAULT_PIPELINE_STEP_LIMIT_INSTRUCTIONS['agent-session-count']
      ]
    ])
  })

  it('gives the sessions of the steps no limit instructions when every limit is switched off', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [{ ...DEVELOP_CYCLE_DEFINITION, limits: { 'round-count': null } }] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.flatMap((cyclePreset) => [
        cyclePreset.round.steps.work.limitInstructions,
        cyclePreset.round.steps.review.limitInstructions
      ])
    ).toStrictEqual([[], []])
  })

  it('gives the instructions of the limits of a step only to the sessions of that step', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            name: 'develop',
            round: {
              steps: {
                work: { ...WORK_STEP_DEFINITION, limits: { duration: 600_000 } },
                review: REVIEW_STEP_DEFINITION
              }
            }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.review.limitInstructions)
    ).toStrictEqual([[DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS['round-count']]])
  })

  it('gives the instructions of the limits of a cycle only to the sessions of that cycle', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          { ...DESIGN_CYCLE_DEFINITION, limits: { cost: 5_000_000 } },
          DEVELOP_AFTER_DESIGN_CYCLE_DEFINITION
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => cyclePreset.round.steps.work.limitInstructions)
    ).toStrictEqual([
      [
        DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS.cost,
        DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS['round-count']
      ],
      [DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS['round-count']]
    ])
  })

  it('needs a verdict to finish a review step and none to finish a work step', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round }) => ({
        work: round.steps.work.isVerdictRequired,
        review: round.steps.review.isVerdictRequired
      }))
    ).toStrictEqual([{ work: false, review: true }])
  })

  it('gives the sessions of every step the text that leads in the list of their given documents', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round }) => [
        round.steps.work.givenDocumentInstructions,
        round.steps.review.givenDocumentInstructions
      ])
    ).toStrictEqual([[PIPELINE_GIVEN_DOCUMENT_INSTRUCTIONS, PIPELINE_GIVEN_DOCUMENT_INSTRUCTIONS]])
  })
})

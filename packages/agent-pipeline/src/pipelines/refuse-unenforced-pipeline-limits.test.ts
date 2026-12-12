import { describe, expect, it } from 'vitest'

import {
  buildPipelinePreset,
  type TPipelineCyclePresetDefinition,
  type TPipelinePresetDefinition
} from '@metanart/agent-pipeline-builder'

import {
  createScriptedPipelineAgents,
  DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION
} from '@/test-fixtures'

import { refuseUnenforcedPipelineLimits } from './refuse-unenforced-pipeline-limits.js'

const { agentPresetByName } = createScriptedPipelineAgents()
const [DESIGN_CYCLE_DEFINITION, DEVELOP_CYCLE_DEFINITION] =
  DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION.cycles

function refuseLimitsOf(pipelinePresetDefinition: TPipelinePresetDefinition): () => void {
  const pipelinePreset = buildPipelinePreset(pipelinePresetDefinition, agentPresetByName)
  return () => {
    refuseUnenforcedPipelineLimits(pipelinePreset)
  }
}

function refuseLimitsOfCycles(
  designCycleDefinition: TPipelineCyclePresetDefinition,
  developCycleDefinition: TPipelineCyclePresetDefinition
): () => void {
  return refuseLimitsOf({ cycles: [designCycleDefinition, developCycleDefinition] })
}

describe('refuseUnenforcedPipelineLimits', () => {
  it('accepts a preset that switches on only limits that the executor enforces', () => {
    const refuseLimits = refuseLimitsOfCycles(
      { ...DESIGN_CYCLE_DEFINITION, limits: { 'round-count': 2 } },
      {
        ...DEVELOP_CYCLE_DEFINITION,
        round: {
          steps: {
            ...DEVELOP_CYCLE_DEFINITION.round.steps,
            work: {
              ...DEVELOP_CYCLE_DEFINITION.round.steps.work,
              limits: { 'agent-session-count': 1 }
            }
          }
        }
      }
    )

    expect(refuseLimits).not.toThrow()
  })

  it.each([
    'end-after-agent-session',
    'end-after-pipeline-step',
    'end-after-round',
    'end-after-cycle'
  ] as const)('accepts the step count of the pipeline with the stop effect %s', (stopEffect) => {
    const refuseLimits = refuseLimitsOf({
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { 'pipeline-step-count': 10 },
      limitStopEffects: { 'pipeline-step-count': stopEffect }
    })

    expect(refuseLimits).not.toThrow()
  })

  it.each(['interrupt', 'end-after-agent-step'] as const)(
    'refuses the step count of the pipeline with the stop effect %s that cuts a running session',
    (stopEffect) => {
      const refuseLimits = refuseLimitsOf({
        ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        limits: { 'pipeline-step-count': 10 },
        limitStopEffects: { 'pipeline-step-count': stopEffect }
      })

      expect(refuseLimits).toThrow(
        expect.objectContaining({
          code: 'PIPELINE_LIMIT_NOT_ENFORCED',
          details: { scope: 'pipeline', limit: 'pipeline-step-count', stopEffect }
        })
      )
    }
  )

  it.each([
    'end-after-agent-step',
    'end-after-agent-session',
    'end-after-pipeline-step',
    'end-after-round',
    'end-after-cycle'
  ] as const)('accepts the token count of the pipeline with the stop effect %s', (stopEffect) => {
    const refuseLimits = refuseLimitsOf({
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { 'token-count': 2_000_000 },
      limitStopEffects: { 'token-count': stopEffect }
    })

    expect(refuseLimits).not.toThrow()
  })

  it('refuses the token count of the pipeline with the stop effect interrupt that cuts a running agent step', () => {
    const refuseLimits = refuseLimitsOf({
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { 'token-count': 2_000_000 },
      limitStopEffects: { 'token-count': 'interrupt' }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: { scope: 'pipeline', limit: 'token-count', stopEffect: 'interrupt' }
      })
    )
  })

  it.each([
    'end-after-agent-session',
    'end-after-pipeline-step',
    'end-after-round',
    'end-after-cycle'
  ] as const)('accepts the duration of the pipeline with the stop effect %s', (stopEffect) => {
    const refuseLimits = refuseLimitsOf({
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { duration: 3_600_000 },
      limitStopEffects: { duration: stopEffect }
    })

    expect(refuseLimits).not.toThrow()
  })

  it.each(['interrupt', 'end-after-agent-step'] as const)(
    'refuses the duration of the pipeline with the stop effect %s that cuts a running session',
    (stopEffect) => {
      const refuseLimits = refuseLimitsOf({
        ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        limits: { duration: 3_600_000 },
        limitStopEffects: { duration: stopEffect }
      })

      expect(refuseLimits).toThrow(
        expect.objectContaining({
          code: 'PIPELINE_LIMIT_NOT_ENFORCED',
          details: { scope: 'pipeline', limit: 'duration', stopEffect }
        })
      )
    }
  )

  it('refuses a limit of the pipeline that the executor does not enforce', () => {
    const refuseLimits = refuseLimitsOf({
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { cost: 5_000_000 }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: { scope: 'pipeline', limit: 'cost', stopEffect: 'end-after-agent-step' }
      })
    )
  })

  it('refuses the session count of the pipeline that the executor enforces only for a pipeline step', () => {
    const refuseLimits = refuseLimitsOf({
      ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      limits: { 'agent-session-count': 5 }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'pipeline',
          limit: 'agent-session-count',
          stopEffect: 'end-after-agent-session'
        }
      })
    )
  })

  it('refuses a limit of a cycle with the stop effect that the executor enforces only for the round count', () => {
    const refuseLimits = refuseLimitsOfCycles(DESIGN_CYCLE_DEFINITION, {
      ...DEVELOP_CYCLE_DEFINITION,
      limits: { cost: 1_000_000 },
      limitStopEffects: { cost: 'end-after-round' }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'cycle',
          cycleName: 'develop',
          limit: 'cost',
          stopEffect: 'end-after-round'
        }
      })
    )
  })

  it('refuses a limit of a cycle that the executor does not enforce', () => {
    const refuseLimits = refuseLimitsOfCycles(DESIGN_CYCLE_DEFINITION, {
      ...DEVELOP_CYCLE_DEFINITION,
      limits: { duration: 3_600_000 }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'cycle',
          cycleName: 'develop',
          limit: 'duration',
          stopEffect: 'end-after-agent-step'
        }
      })
    )
  })

  it('refuses the round count of a cycle with a stop effect that the executor does not enforce', () => {
    const refuseLimits = refuseLimitsOfCycles(
      {
        ...DESIGN_CYCLE_DEFINITION,
        limits: { 'round-count': 2 },
        limitStopEffects: { 'round-count': 'end-after-pipeline-step' }
      },
      DEVELOP_CYCLE_DEFINITION
    )

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'cycle',
          cycleName: 'design',
          limit: 'round-count',
          stopEffect: 'end-after-pipeline-step'
        }
      })
    )
  })

  it('refuses a limit of a round that the executor does not enforce', () => {
    const refuseLimits = refuseLimitsOfCycles(DESIGN_CYCLE_DEFINITION, {
      ...DEVELOP_CYCLE_DEFINITION,
      round: { ...DEVELOP_CYCLE_DEFINITION.round, limits: { cost: 1_000_000 } }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'round',
          cycleName: 'develop',
          limit: 'cost',
          stopEffect: 'end-after-agent-step'
        }
      })
    )
  })

  it('refuses a limit of a pipeline step that the executor does not enforce', () => {
    const refuseLimits = refuseLimitsOfCycles(DESIGN_CYCLE_DEFINITION, {
      ...DEVELOP_CYCLE_DEFINITION,
      round: {
        steps: {
          ...DEVELOP_CYCLE_DEFINITION.round.steps,
          review: {
            ...DEVELOP_CYCLE_DEFINITION.round.steps.review,
            limits: { 'token-count': 100_000 }
          }
        }
      }
    })

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'pipeline-step',
          cycleName: 'develop',
          stepKind: 'review',
          limit: 'token-count',
          stopEffect: 'end-after-agent-step'
        }
      })
    )
  })

  it('refuses the session count of a pipeline step with a stop effect that cuts its running session', () => {
    const refuseLimits = refuseLimitsOfCycles(
      {
        ...DESIGN_CYCLE_DEFINITION,
        round: {
          steps: {
            ...DESIGN_CYCLE_DEFINITION.round.steps,
            work: {
              ...DESIGN_CYCLE_DEFINITION.round.steps.work,
              limits: { 'agent-session-count': 1 },
              limitStopEffects: { 'agent-session-count': 'interrupt' }
            }
          }
        }
      },
      DEVELOP_CYCLE_DEFINITION
    )

    expect(refuseLimits).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: {
          scope: 'pipeline-step',
          cycleName: 'design',
          stepKind: 'work',
          limit: 'agent-session-count',
          stopEffect: 'interrupt'
        }
      })
    )
  })
})

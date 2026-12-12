import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  buildPipelinePreset,
  type TPipelinePreset,
  type TPipelinePresetDefinition
} from '@metanart/agent-pipeline-builder'

import {
  createScriptedPipelineAgents,
  DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION
} from '@/test-fixtures'

import type { TPipelineRun, TPipelineSession } from './pipeline-run.types.js'
import { stopPipelineRunAtLimits } from './stop-pipeline-run-at-limits.js'

const WORK_SESSION: TPipelineSession = {
  stepKind: 'work',
  agentPresetName: 'developer',
  sessionPath: 'sessions/001-developer',
  endReason: 'agent-ended',
  finishedDocuments: [{ kind: 'report', path: 'sessions/001-developer/report.md' }],
  verdict: null,
  agentStepCount: 3,
  inputTokenCount: 1200,
  outputTokenCount: 300,
  cachedInputTokenCount: 0,
  totalTokenCount: 1500
}

const REVIEW_SESSION: TPipelineSession = {
  ...WORK_SESSION,
  stepKind: 'review',
  agentPresetName: 'reviewer',
  sessionPath: 'sessions/002-reviewer',
  finishedDocuments: [{ kind: 'findings', path: 'sessions/002-reviewer/findings.md' }],
  verdict: 'changes-required'
}

const RUN_STARTED_AT = '2026-12-12T09:00:00.000Z'

const ELAPSED_DURATION = 5_400_000

const CHECKED_TIME = Date.parse(RUN_STARTED_AT) + ELAPSED_DURATION

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: RUN_STARTED_AT,
  cycles: [
    {
      name: 'design',
      rounds: [{ outcome: 'approved', sessions: [WORK_SESSION, REVIEW_SESSION] }]
    },
    {
      name: 'develop',
      rounds: [{ outcome: 'changes-required', sessions: [WORK_SESSION, REVIEW_SESSION] }]
    }
  ]
}

const STARTED_STEP_COUNT = 4

const SPENT_TOKEN_COUNT = 6000

const WITHHOLDING_STOP_EFFECTS = [
  { stopEffect: 'interrupt', startingScope: 'pipeline-step' },
  { stopEffect: 'interrupt', startingScope: 'round' },
  { stopEffect: 'interrupt', startingScope: 'cycle' },
  { stopEffect: 'end-after-agent-step', startingScope: 'pipeline-step' },
  { stopEffect: 'end-after-agent-step', startingScope: 'round' },
  { stopEffect: 'end-after-agent-step', startingScope: 'cycle' },
  { stopEffect: 'end-after-agent-session', startingScope: 'pipeline-step' },
  { stopEffect: 'end-after-agent-session', startingScope: 'round' },
  { stopEffect: 'end-after-agent-session', startingScope: 'cycle' },
  { stopEffect: 'end-after-pipeline-step', startingScope: 'pipeline-step' },
  { stopEffect: 'end-after-pipeline-step', startingScope: 'round' },
  { stopEffect: 'end-after-pipeline-step', startingScope: 'cycle' },
  { stopEffect: 'end-after-round', startingScope: 'round' },
  { stopEffect: 'end-after-round', startingScope: 'cycle' },
  { stopEffect: 'end-after-cycle', startingScope: 'cycle' }
] as const

const LETTING_STOP_EFFECTS = [
  { stopEffect: 'end-after-round', startingScope: 'pipeline-step' },
  { stopEffect: 'end-after-cycle', startingScope: 'pipeline-step' },
  { stopEffect: 'end-after-cycle', startingScope: 'round' }
] as const

const { agentPresetByName } = createScriptedPipelineAgents()

function buildPipelineLimits(
  pipelineLimitDefinition: Pick<TPipelinePresetDefinition, 'limits' | 'limitStopEffects'>
): TPipelinePreset['limits'] {
  return buildPipelinePreset(
    { ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, ...pipelineLimitDefinition },
    agentPresetByName
  ).limits
}

describe('stopPipelineRunAtLimits', () => {
  it.each(WITHHOLDING_STOP_EFFECTS)(
    'stops the run before a $startingScope when it has started as many steps as the step count of the pipeline allows and its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { 'pipeline-step-count': STARTED_STEP_COUNT },
          limitStopEffects: { 'pipeline-step-count': stopEffect }
        }),
        startingScope
      })

      expect(stoppedRun).toEqual({
        ...PIPELINE_RUN,
        stop: { scope: 'pipeline', limit: 'pipeline-step-count' }
      })
    }
  )

  it.each(LETTING_STOP_EFFECTS)(
    'lets a $startingScope start after the step count of the pipeline is reached when its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { 'pipeline-step-count': STARTED_STEP_COUNT },
          limitStopEffects: { 'pipeline-step-count': stopEffect }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it.each(['pipeline-step', 'round', 'cycle'] as const)(
    'lets a %s start while the run has started fewer steps than the step count of the pipeline allows',
    (startingScope) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { 'pipeline-step-count': STARTED_STEP_COUNT + 1 }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it.each(WITHHOLDING_STOP_EFFECTS)(
    'stops the run before a $startingScope when its sessions have spent as many tokens as the token count of the pipeline allows and its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { 'token-count': SPENT_TOKEN_COUNT },
          limitStopEffects: { 'token-count': stopEffect }
        }),
        startingScope
      })

      expect(stoppedRun).toEqual({
        ...PIPELINE_RUN,
        stop: { scope: 'pipeline', limit: 'token-count' }
      })
    }
  )

  it.each(LETTING_STOP_EFFECTS)(
    'lets a $startingScope start after the token count of the pipeline is reached when its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { 'token-count': SPENT_TOKEN_COUNT },
          limitStopEffects: { 'token-count': stopEffect }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it.each(['pipeline-step', 'round', 'cycle'] as const)(
    'lets a %s start while the sessions of the run have spent fewer tokens than the token count of the pipeline allows',
    (startingScope) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { 'token-count': SPENT_TOKEN_COUNT + 1 },
          limitStopEffects: { 'token-count': 'end-after-pipeline-step' }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it('names the token count as the stop of a run that has reached the step count of the pipeline as well', () => {
    const stoppedRun = stopPipelineRunAtLimits({
      pipelineRun: PIPELINE_RUN,
      currentTime: CHECKED_TIME,
      pipelineLimits: buildPipelineLimits({
        limits: { 'token-count': SPENT_TOKEN_COUNT, 'pipeline-step-count': STARTED_STEP_COUNT },
        limitStopEffects: {
          'token-count': 'end-after-pipeline-step',
          'pipeline-step-count': 'end-after-pipeline-step'
        }
      }),
      startingScope: 'pipeline-step'
    })

    expect(stoppedRun?.stop).toEqual({ scope: 'pipeline', limit: 'token-count' })
  })

  it('names the step count as the stop of a run whose reached token count lets the round start', () => {
    const stoppedRun = stopPipelineRunAtLimits({
      pipelineRun: PIPELINE_RUN,
      currentTime: CHECKED_TIME,
      pipelineLimits: buildPipelineLimits({
        limits: { 'token-count': SPENT_TOKEN_COUNT, 'pipeline-step-count': STARTED_STEP_COUNT },
        limitStopEffects: {
          'token-count': 'end-after-cycle',
          'pipeline-step-count': 'end-after-pipeline-step'
        }
      }),
      startingScope: 'round'
    })

    expect(stoppedRun?.stop).toEqual({ scope: 'pipeline', limit: 'pipeline-step-count' })
  })

  it.each(WITHHOLDING_STOP_EFFECTS)(
    'stops the run before a $startingScope when the time from its start has reached the duration of the pipeline and its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { duration: ELAPSED_DURATION },
          limitStopEffects: { duration: stopEffect }
        }),
        startingScope
      })

      expect(stoppedRun).toEqual({
        ...PIPELINE_RUN,
        stop: { scope: 'pipeline', limit: 'duration' }
      })
    }
  )

  it.each(LETTING_STOP_EFFECTS)(
    'lets a $startingScope start after the duration of the pipeline is reached when its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { duration: ELAPSED_DURATION },
          limitStopEffects: { duration: stopEffect }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it.each(['pipeline-step', 'round', 'cycle'] as const)(
    'lets a %s start while the time from the start of the run is shorter than the duration of the pipeline',
    (startingScope) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
        currentTime: CHECKED_TIME,
        pipelineLimits: buildPipelineLimits({
          limits: { duration: ELAPSED_DURATION + 1 },
          limitStopEffects: { duration: 'end-after-pipeline-step' }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it('names the duration as the stop of a run that has reached the token count of the pipeline as well', () => {
    const stoppedRun = stopPipelineRunAtLimits({
      pipelineRun: PIPELINE_RUN,
      currentTime: CHECKED_TIME,
      pipelineLimits: buildPipelineLimits({
        limits: { duration: ELAPSED_DURATION, 'token-count': SPENT_TOKEN_COUNT },
        limitStopEffects: {
          duration: 'end-after-pipeline-step',
          'token-count': 'end-after-pipeline-step'
        }
      }),
      startingScope: 'pipeline-step'
    })

    expect(stoppedRun?.stop).toEqual({ scope: 'pipeline', limit: 'duration' })
  })

  it('lets a cycle start in a pipeline without a step count', () => {
    const stoppedRun = stopPipelineRunAtLimits({
      pipelineRun: PIPELINE_RUN,
      currentTime: CHECKED_TIME,
      pipelineLimits: buildPipelineLimits({}),
      startingScope: 'cycle'
    })

    expect(stoppedRun).toBeUndefined()
  })
})

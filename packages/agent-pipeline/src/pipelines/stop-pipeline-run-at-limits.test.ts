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

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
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
  it.each([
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
  ] as const)(
    'stops the run before a $startingScope when it has started as many steps as the step count of the pipeline allows and its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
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

  it.each([
    { stopEffect: 'end-after-round', startingScope: 'pipeline-step' },
    { stopEffect: 'end-after-cycle', startingScope: 'pipeline-step' },
    { stopEffect: 'end-after-cycle', startingScope: 'round' }
  ] as const)(
    'lets a $startingScope start after the step count of the pipeline is reached when its stop effect is $stopEffect',
    ({ stopEffect, startingScope }) => {
      const stoppedRun = stopPipelineRunAtLimits({
        pipelineRun: PIPELINE_RUN,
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
        pipelineLimits: buildPipelineLimits({
          limits: { 'pipeline-step-count': STARTED_STEP_COUNT + 1 }
        }),
        startingScope
      })

      expect(stoppedRun).toBeUndefined()
    }
  )

  it('lets a cycle start in a pipeline without a step count', () => {
    const stoppedRun = stopPipelineRunAtLimits({
      pipelineRun: PIPELINE_RUN,
      pipelineLimits: buildPipelineLimits({}),
      startingScope: 'cycle'
    })

    expect(stoppedRun).toBeUndefined()
  })
})

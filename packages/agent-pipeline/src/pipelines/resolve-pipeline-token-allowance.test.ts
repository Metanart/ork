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
import { resolvePipelineTokenAllowance } from './resolve-pipeline-token-allowance.js'

const WORK_SESSION: TPipelineSession = {
  stepKind: 'work',
  agentPresetName: 'architect',
  sessionPath: 'sessions/001-architect',
  endReason: 'agent-ended',
  finishedDocuments: [{ kind: 'design', path: 'sessions/001-architect/design.md' }],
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
  verdict: 'approved',
  totalTokenCount: 1000
}

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: '2026-12-12T09:00:00.000Z',
  cycles: [
    {
      name: 'design',
      rounds: [{ outcome: 'approved', sessions: [WORK_SESSION, REVIEW_SESSION] }]
    }
  ]
}

const { agentPresetByName } = createScriptedPipelineAgents()

function buildPipelineLimits(
  pipelineLimitDefinition: Pick<TPipelinePresetDefinition, 'limits' | 'limitStopEffects'>
): TPipelinePreset['limits'] {
  return buildPipelinePreset(
    { ...DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, ...pipelineLimitDefinition },
    agentPresetByName
  ).limits
}

describe('resolvePipelineTokenAllowance', () => {
  it('gives a session the tokens that the run and its current round have left of the token count of the pipeline', () => {
    const tokenAllowance = resolvePipelineTokenAllowance({
      pipelineRun: PIPELINE_RUN,
      currentRoundSessions: [{ ...WORK_SESSION, totalTokenCount: 700 }],
      pipelineLimits: buildPipelineLimits({ limits: { 'token-count': 10_000 } })
    })

    expect(tokenAllowance).toBe(6800)
  })

  it.each([
    'end-after-agent-session',
    'end-after-pipeline-step',
    'end-after-round',
    'end-after-cycle'
  ] as const)(
    'gives a session no token allowance when the token count of the pipeline has the stop effect %s',
    (stopEffect) => {
      const tokenAllowance = resolvePipelineTokenAllowance({
        pipelineRun: PIPELINE_RUN,
        currentRoundSessions: [],
        pipelineLimits: buildPipelineLimits({
          limits: { 'token-count': 10_000 },
          limitStopEffects: { 'token-count': stopEffect }
        })
      })

      expect(tokenAllowance).toBeUndefined()
    }
  )

  it('gives a session no token allowance in a pipeline without a token count', () => {
    const tokenAllowance = resolvePipelineTokenAllowance({
      pipelineRun: PIPELINE_RUN,
      currentRoundSessions: [],
      pipelineLimits: buildPipelineLimits({})
    })

    expect(tokenAllowance).toBeUndefined()
  })
})

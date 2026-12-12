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

import type { TPipelineRun } from './pipeline-run.types.js'
import { resolvePipelineDeadline } from './resolve-pipeline-deadline.js'

const RUN_STARTED_AT = '2026-12-12T09:00:00.000Z'

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: RUN_STARTED_AT,
  cycles: []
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

describe('resolvePipelineDeadline', () => {
  it('gives a session the time at which the run reaches the duration of the pipeline', () => {
    const deadline = resolvePipelineDeadline({
      pipelineRun: PIPELINE_RUN,
      pipelineLimits: buildPipelineLimits({ limits: { duration: 7_200_000 } })
    })

    expect(deadline).toBe(Date.parse(RUN_STARTED_AT) + 7_200_000)
  })

  it.each([
    'end-after-agent-session',
    'end-after-pipeline-step',
    'end-after-round',
    'end-after-cycle'
  ] as const)(
    'gives a session no deadline when the duration of the pipeline has the stop effect %s',
    (stopEffect) => {
      const deadline = resolvePipelineDeadline({
        pipelineRun: PIPELINE_RUN,
        pipelineLimits: buildPipelineLimits({
          limits: { duration: 7_200_000 },
          limitStopEffects: { duration: stopEffect }
        })
      })

      expect(deadline).toBeUndefined()
    }
  )

  it('gives a session no deadline in a pipeline without a duration', () => {
    const deadline = resolvePipelineDeadline({
      pipelineRun: PIPELINE_RUN,
      pipelineLimits: buildPipelineLimits({})
    })

    expect(deadline).toBeUndefined()
  })
})

import { describe, expect, it } from 'vitest'

import { buildPipelinePreset, type TPipelineStepPreset } from '@metanart/agent-pipeline-builder'

import { createScriptedPipelineAgents } from '@/test-fixtures'

import { isPipelineStepFinished } from './is-pipeline-step-finished.js'
import type { TPipelineSession } from './pipeline-run.types.js'

const { agentPresetByName } = createScriptedPipelineAgents()

const WORK_SESSION: TPipelineSession = {
  stepKind: 'work',
  agentPresetName: 'developer',
  sessionPath: 'sessions/001-developer',
  endReason: 'agent-ended',
  finishedDocuments: [{ kind: 'report', path: 'sessions/001-developer/documents/report.md' }],
  verdict: null,
  agentStepCount: 3,
  inputTokenCount: 36,
  outputTokenCount: 15,
  cachedInputTokenCount: 0,
  totalTokenCount: 51
}

function buildWorkStepPreset(): TPipelineStepPreset {
  const [cyclePreset] = buildPipelinePreset(
    {
      cycles: [
        {
          name: 'develop',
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
  if (cyclePreset === undefined) {
    throw new Error('The pipeline preset of the test has no cycle')
  }
  return cyclePreset.round.steps.work
}

describe('isPipelineStepFinished', () => {
  it('finishes a step whose preset needs no verdict when its agent ended with the result document finished', () => {
    expect(isPipelineStepFinished(buildWorkStepPreset(), WORK_SESSION)).toBe(true)
  })

  it('does not finish a step whose preset needs a verdict when its session submitted none', () => {
    const stepPreset = { ...buildWorkStepPreset(), isVerdictRequired: true }

    expect(isPipelineStepFinished(stepPreset, WORK_SESSION)).toBe(false)
  })

  it('finishes a step whose preset needs a verdict when its session submitted one', () => {
    const stepPreset = { ...buildWorkStepPreset(), isVerdictRequired: true }

    expect(isPipelineStepFinished(stepPreset, { ...WORK_SESSION, verdict: 'approved' })).toBe(true)
  })
})

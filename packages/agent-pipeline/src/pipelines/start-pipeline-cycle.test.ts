import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import type { TPipelineRound, TPipelineRoundOutcome, TPipelineRun } from './pipeline-run.types.js'
import { startPipelineCycle } from './start-pipeline-cycle.js'

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: '2026-12-12T09:00:00.000Z',
  cycles: []
}

function createRound(outcome: TPipelineRoundOutcome): TPipelineRound {
  return { outcome, sessions: [] }
}

describe('startPipelineCycle', () => {
  it('starts the first cycle of a run without rounds', () => {
    const pipelineRun = startPipelineCycle({ pipelineRun: PIPELINE_RUN, cycleName: 'design' })

    expect(pipelineRun?.cycles).toEqual([{ name: 'design', rounds: [] }])
  })

  it('starts the next cycle after the last round of the cycle before it was approved', () => {
    const designCycleRun = {
      name: 'design',
      rounds: [createRound('changes-required'), createRound('approved')]
    }

    const pipelineRun = startPipelineCycle({
      pipelineRun: { ...PIPELINE_RUN, cycles: [designCycleRun] },
      cycleName: 'develop'
    })

    expect(pipelineRun?.cycles).toEqual([designCycleRun, { name: 'develop', rounds: [] }])
  })

  it('starts no next cycle after a cycle whose last round required changes', () => {
    const pipelineRun = startPipelineCycle({
      pipelineRun: {
        ...PIPELINE_RUN,
        cycles: [{ name: 'design', rounds: [createRound('changes-required')] }]
      },
      cycleName: 'develop'
    })

    expect(pipelineRun).toBeUndefined()
  })

  it('starts no next cycle after a cycle that ran no round', () => {
    const pipelineRun = startPipelineCycle({
      pipelineRun: { ...PIPELINE_RUN, cycles: [{ name: 'design', rounds: [] }] },
      cycleName: 'develop'
    })

    expect(pipelineRun).toBeUndefined()
  })

  it('starts no next cycle after a cycle whose last round did not finish', () => {
    const pipelineRun = startPipelineCycle({
      pipelineRun: {
        ...PIPELINE_RUN,
        cycles: [{ name: 'design', rounds: [createRound('not-finished')] }]
      },
      cycleName: 'develop'
    })

    expect(pipelineRun).toBeUndefined()
  })
})

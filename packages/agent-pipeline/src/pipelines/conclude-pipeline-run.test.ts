import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { concludePipelineRun } from './conclude-pipeline-run.js'
import type { TPipelineRun } from './pipeline-run.types.js'

const PIPELINE_RUN: TPipelineRun = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  branch: 'pipeline/parse-duration',
  taskDirectory: resolve('tasks', 'parse-duration'),
  cycles: []
}

describe('concludePipelineRun', () => {
  it('concludes with the outcome of the last round of the last cycle', () => {
    const cycles = [
      { name: 'design', rounds: [{ outcome: 'approved' as const, sessions: [] }] },
      {
        name: 'develop',
        rounds: [
          { outcome: 'approved' as const, sessions: [] },
          { outcome: 'changes-required' as const, sessions: [] }
        ]
      }
    ]

    const result = concludePipelineRun({ ...PIPELINE_RUN, cycles })

    expect(result).toEqual({
      outcome: 'changes-required',
      workDirectory: resolve('work'),
      branch: 'pipeline/parse-duration',
      taskDirectory: resolve('tasks', 'parse-duration'),
      cycles
    })
  })

  it('concludes as not finished when the last cycle ran no round', () => {
    const result = concludePipelineRun({
      ...PIPELINE_RUN,
      cycles: [{ name: 'design', rounds: [] }]
    })

    expect(result.outcome).toBe('not-finished')
  })
})

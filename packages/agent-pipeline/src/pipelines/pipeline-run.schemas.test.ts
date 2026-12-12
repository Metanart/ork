import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { pipelineRunResultSchema, pipelineRunSchema } from './pipeline-run.schemas.js'

const PIPELINE_RUN_RESULT = {
  outcome: 'not-finished',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  cycles: [{ name: 'develop', rounds: [] }]
} as const

const PIPELINE_RUN = {
  taskId: 'parse-duration',
  task: 'Add the function parseDuration to the work folder.',
  workDirectory: resolve('work'),
  taskDirectory: resolve('tasks', 'parse-duration'),
  startedAt: '2026-12-12T09:00:00.000Z',
  cycles: [{ name: 'develop', rounds: [] }]
} as const

describe('pipelineRunResultSchema', () => {
  it.each([
    { endName: 'a finish', end: { type: 'finish' } },
    {
      endName: 'a stop by a limit of the pipeline',
      end: { type: 'stop', scope: 'pipeline', limit: 'pipeline-step-count' }
    },
    {
      endName: 'a stop by the duration of the pipeline',
      end: { type: 'stop', scope: 'pipeline', limit: 'duration' }
    },
    {
      endName: 'a stop by the token count of the pipeline',
      end: { type: 'stop', scope: 'pipeline', limit: 'token-count' }
    },
    {
      endName: 'a stop by a limit of a cycle',
      end: { type: 'stop', scope: 'cycle', cycleName: 'develop', limit: 'round-count' }
    },
    {
      endName: 'a stop by a limit of an agent session',
      end: {
        type: 'stop',
        scope: 'agent-session',
        cycleName: 'develop',
        stepKind: 'work',
        limit: 'agent-step-count'
      }
    },
    {
      endName: 'an incomplete end of an agent session',
      end: {
        type: 'incomplete-end',
        scope: 'agent-session',
        cycleName: 'develop',
        stepKind: 'review'
      }
    },
    {
      endName: 'an incomplete end of the pipeline',
      end: { type: 'incomplete-end', scope: 'pipeline' }
    }
  ])('keeps $endName as the end of a result', ({ end }) => {
    const result = pipelineRunResultSchema.parse({ ...PIPELINE_RUN_RESULT, end })

    expect(result).toEqual({ ...PIPELINE_RUN_RESULT, end })
  })
})

describe('pipelineRunSchema', () => {
  it.each(['duration', 'pipeline-step-count', 'token-count'] as const)(
    'keeps the stop that the %s of the pipeline recorded in a run',
    (limit) => {
      const stop = { scope: 'pipeline', limit } as const

      const pipelineRun = pipelineRunSchema.parse({ ...PIPELINE_RUN, stop })

      expect(pipelineRun).toEqual({ ...PIPELINE_RUN, stop })
    }
  )

  it('refuses a run without the time at which it started', () => {
    const parseResult = pipelineRunSchema.safeParse({ ...PIPELINE_RUN, startedAt: undefined })

    expect(parseResult.error?.issues.map((issue) => issue.path)).toEqual([['startedAt']])
  })
})

import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import { parsePipelinePreset } from './parse-pipeline-preset.js'

const BUILT_PIPELINE_PRESET = buildPipelinePreset(
  {
    limits: { duration: 3_600_000 },
    cycles: [
      {
        name: 'design',
        round: {
          steps: {
            work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
            review: { agentPresetName: 'reviewer' }
          }
        }
      },
      {
        name: 'develop',
        givenDocuments: [{ cycleName: 'design', stepKind: 'work' }],
        round: {
          steps: {
            work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
            review: {
              agentPresetName: 'reviewer',
              stopHandlers: {
                'after-stop': [{ handler: 'retry', runCondition: 'always', maximumRepeatCount: 1 }]
              }
            }
          }
        }
      }
    ]
  },
  {
    architect: buildAgentPreset({ role: 'architect' }),
    developer: buildAgentPreset({ role: 'developer' }),
    reviewer: buildAgentPreset({ role: 'reviewer' })
  }
)

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }
  throw new Error('The run did not fail')
}

describe('parsePipelinePreset', () => {
  it('returns a built pipeline preset that was written as JSON as it was built', () => {
    const writtenPreset: unknown = JSON.parse(JSON.stringify(BUILT_PIPELINE_PRESET))

    expect(parsePipelinePreset(writtenPreset)).toStrictEqual(BUILT_PIPELINE_PRESET)
  })

  it('rejects a value that is not a pipeline preset and names the wrong field and the given details', () => {
    const parseError = catchError(() =>
      parsePipelinePreset(
        { ...BUILT_PIPELINE_PRESET, cycles: 'design' },
        { filePath: 'pipelines/design.json' }
      )
    )

    expect(parseError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'invalid-pipeline-preset',
      details: { filePath: 'pipelines/design.json' },
      problems: [expect.objectContaining({ path: ['cycles'] })]
    })
  })

  it('rejects a stop handler that the builder does not know', () => {
    const [designCyclePreset, ...laterCyclePresets] = BUILT_PIPELINE_PRESET.cycles
    const parseError = catchError(() =>
      parsePipelinePreset({
        ...BUILT_PIPELINE_PRESET,
        cycles: [
          {
            ...designCyclePreset,
            stopHandlers: {
              ...designCyclePreset?.stopHandlers,
              'after-stop': [{ handler: 'resume', runCondition: 'always', maximumRepeatCount: 1 }]
            }
          },
          ...laterCyclePresets
        ]
      })
    )

    expect(parseError).toMatchObject({ code: 'invalid-pipeline-preset' })
  })
})

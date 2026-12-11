import { describe, expect, it } from 'vitest'

import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'

import { assertAgentPipelineBuilderConfig } from './assert-agent-pipeline-builder-config.js'

const AGENT_PRESET_PATH = ['agentPresets', 'developer'] as const

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }

  return null
}

function catchConfigError(config: unknown): unknown {
  return catchError(() => {
    assertAgentPipelineBuilderConfig(config)
  })
}

function findConfigProblems(config: unknown): unknown {
  const error = catchConfigError(config)

  if (error instanceof AgentPipelineBuilderError) {
    return error.problems.map(({ path, code }) => ({ path, code }))
  }

  return error
}

function buildConfigOfAgentPreset(agentPresetDefinition: Record<string, unknown>): unknown {
  return { agentPresets: { developer: { role: 'developer', ...agentPresetDefinition } } }
}

const PIPELINE_PRESET_PATH = ['pipelinePresets', 'develop-and-review'] as const

const DEVELOP_WORK_STEP_DEFINITION = { agentPresetName: 'developer', resultDocumentKind: 'report' }

const DEVELOP_REVIEW_STEP_DEFINITION = { agentPresetName: 'reviewer' }

const DEVELOP_ROUND_DEFINITION = {
  steps: { work: DEVELOP_WORK_STEP_DEFINITION, review: DEVELOP_REVIEW_STEP_DEFINITION }
}

const DEVELOP_CYCLE_DEFINITION = { name: 'develop', round: DEVELOP_ROUND_DEFINITION }

const DEVELOP_PIPELINE_PRESET_DEFINITION = { cycles: [DEVELOP_CYCLE_DEFINITION] }

function buildConfigOfPipelinePreset(pipelinePresetDefinition: Record<string, unknown>): unknown {
  return {
    pipelinePresets: {
      'develop-and-review': { ...DEVELOP_PIPELINE_PRESET_DEFINITION, ...pipelinePresetDefinition }
    }
  }
}

function buildConfigOfPipelineCycle(cycleDefinition: Record<string, unknown>): unknown {
  return buildConfigOfPipelinePreset({
    cycles: [{ ...DEVELOP_CYCLE_DEFINITION, ...cycleDefinition }]
  })
}

function buildConfigOfPipelineRound(roundDefinition: Record<string, unknown>): unknown {
  return buildConfigOfPipelineCycle({ round: { ...DEVELOP_ROUND_DEFINITION, ...roundDefinition } })
}

function buildConfigOfPipelineSteps(stepDefinitions: Record<string, unknown>): unknown {
  return buildConfigOfPipelineRound({
    steps: { ...DEVELOP_ROUND_DEFINITION.steps, ...stepDefinitions }
  })
}

describe('assertAgentPipelineBuilderConfig', () => {
  it('accepts an empty config', () => {
    expect(catchConfigError({})).toBeNull()
  })

  it('accepts a config that sets every part', () => {
    const config = {
      outputDirectory: 'presets',
      buildOptions: {
        modelNameByTier: { strong: 'strong-model', balanced: 'balanced-model', fast: 'fast-model' },
        roleInstructions: { developer: 'Custom role instructions.' },
        specializationInstructions: { frontend: 'Custom specialization instructions.' },
        toolDescriptions: { 'finish-document': 'A custom description.' },
        sessionLimitInstructions: { duration: 'Custom instructions.', cost: null },
        stepLimitInstructions: { 'output-token-count': null },
        toolCallLimitInstructions: { 'tool-result-token-count': 'Custom instructions.' },
        sessionStopEffectInstructions: { interrupt: null },
        sessionNoticeInstructions: { 'write-handover': 'Custom instructions.' },
        sessionStopAnnouncementInstructions: 'Custom instructions.',
        sessionCompactionInstructions: null,
        stepLimitWarningInstructions: { 'input-token-count': 'Custom instructions.' }
      },
      rolePresets: {
        reviewer: { model: { tier: 'balanced', effort: null }, capabilities: ['read-files'] }
      },
      agentPresets: {
        'frontend-developer': {
          role: 'developer',
          specialization: 'frontend',
          model: {
            name: 'main-model',
            tier: null,
            fallbackNames: ['fallback-model'],
            effort: 'high',
            temperature: 0.2
          },
          tools: ['finish-document'],
          capabilities: ['read-files', 'write-files', 'run-commands'],
          writtenDocumentKinds: ['report', 'handover'],
          session: {
            limits: { duration: 3_600_000, 'agent-step-count': null, 'subagent-depth': 1 },
            limitStopEffects: { duration: 'end-after-agent-step' },
            notices: {
              'warn-before-stop': { thresholdRatio: 0.8 },
              'update-checkpoint': { intervalByLimit: { 'agent-step-count': 10 } },
              'write-handover': { reservedAgentStepCount: 5 }
            },
            compaction: { thresholdRatio: 0.7 }
          },
          step: {
            limits: { 'input-token-count': 200_000 },
            limitStopEffects: { 'tool-call-count': 'skip-tool-call' }
          },
          toolCall: {
            limits: { 'tool-result-token-count': 20_000 },
            limitStopEffects: { 'tool-result-token-count': 'truncate-tool-result' }
          }
        }
      },
      documentKindForms: {
        report: {
          purpose: 'A custom purpose.',
          sections: [{ heading: 'Summary', isRequired: true, instructions: 'Sum the work up.' }]
        }
      },
      pipelinePresets: {
        'design-then-develop': {
          limits: { duration: 7_200_000, 'pipeline-step-count': 12, 'agent-session-count': null },
          limitStopEffects: { cost: 'end-after-cycle' },
          cycles: [
            {
              name: 'design',
              round: {
                steps: {
                  work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
                  review: {
                    agentPresetName: 'reviewer',
                    sessionTask: {
                      firstRound: 'Review the design against the code of the work folder.',
                      laterRound:
                        'Check that the design resolves each finding of the previous round.'
                    }
                  }
                }
              }
            },
            {
              name: 'develop',
              givenDocuments: [{ cycleName: 'design', stepKind: 'work' }],
              limits: { 'round-count': 2, cost: 10_000_000 },
              limitStopEffects: { 'round-count': 'end-after-round' },
              round: {
                limits: { 'token-count': 1_000_000 },
                limitStopEffects: { 'token-count': 'end-after-pipeline-step' },
                steps: {
                  work: {
                    agentPresetName: 'frontend-developer',
                    resultDocumentKind: 'report',
                    limits: { 'agent-session-count': 2 },
                    limitStopEffects: { 'agent-session-count': 'end-after-agent-session' }
                  },
                  review: {
                    agentPresetName: 'reviewer',
                    limits: { cost: 2_000_000 },
                    limitStopEffects: { cost: 'interrupt' }
                  }
                }
              }
            }
          ]
        }
      }
    }

    expect(catchConfigError(config)).toBeNull()
  })

  it.each([
    {
      title: 'no subagents as the maximum of the subagent depth',
      agentPresetDefinition: { session: { limits: { 'subagent-depth': 0 } } }
    },
    {
      title: 'a session limit that is switched off',
      agentPresetDefinition: { session: { limits: { 'agent-step-count': null } } }
    },
    {
      title: 'a threshold ratio of the warning just above 0',
      agentPresetDefinition: {
        session: { notices: { 'warn-before-stop': { thresholdRatio: 0.01 } } }
      }
    },
    {
      title: 'a threshold ratio of the compaction just below 1',
      agentPresetDefinition: { session: { compaction: { thresholdRatio: 0.99 } } }
    },
    {
      title: 'one reserved step',
      agentPresetDefinition: {
        session: { notices: { 'write-handover': { reservedAgentStepCount: 1 } } }
      }
    },
    {
      title: 'every notice switched off',
      agentPresetDefinition: {
        session: {
          notices: { 'warn-before-stop': null, 'update-checkpoint': null, 'write-handover': null }
        }
      }
    },
    {
      title: 'the compaction switched off',
      agentPresetDefinition: { session: { compaction: null } }
    },
    { title: 'the temperature 0', agentPresetDefinition: { model: { temperature: 0 } } },
    { title: 'a temperature above 1', agentPresetDefinition: { model: { temperature: 2 } } }
  ])('accepts $title', ({ agentPresetDefinition }) => {
    expect(catchConfigError(buildConfigOfAgentPreset(agentPresetDefinition))).toBeNull()
  })

  it('rejects an invalid config with the code of the error and no details', () => {
    expect(catchConfigError({ outputDirectory: 42 })).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'invalid-config',
      details: {}
    })
  })

  it('keeps the given details in the error of an invalid config', () => {
    const error = catchError(() => {
      assertAgentPipelineBuilderConfig(
        { outputDirectory: 42 },
        { configFilePath: 'custom.config.ts' }
      )
    })

    expect(error).toMatchObject({
      code: 'invalid-config',
      details: { configFilePath: 'custom.config.ts' }
    })
  })

  it.each([
    { title: 'a number', config: 5 },
    { title: 'a text', config: 'text' },
    { title: 'null', config: null },
    { title: 'a list', config: [] }
  ])('rejects $title as the config', ({ config }) => {
    expect(findConfigProblems(config)).toStrictEqual([{ path: [], code: 'invalid_type' }])
  })

  it.each([
    {
      title: 'a session limit of 0',
      agentPresetDefinition: { session: { limits: { 'agent-step-count': 0 } } },
      path: ['session', 'limits', 'agent-step-count'],
      code: 'too_small'
    },
    {
      title: 'a negative session limit',
      agentPresetDefinition: { session: { limits: { duration: -1 } } },
      path: ['session', 'limits', 'duration'],
      code: 'too_small'
    },
    {
      title: 'a session limit with a fraction',
      agentPresetDefinition: { session: { limits: { 'agent-step-count': 1.5 } } },
      path: ['session', 'limits', 'agent-step-count'],
      code: 'invalid_type'
    },
    {
      title: 'a session limit that is not a number',
      agentPresetDefinition: { session: { limits: { duration: Number.NaN } } },
      path: ['session', 'limits', 'duration'],
      code: 'invalid_type'
    },
    {
      title: 'a session limit given as a text',
      agentPresetDefinition: { session: { limits: { duration: '100' } } },
      path: ['session', 'limits', 'duration'],
      code: 'invalid_type'
    },
    {
      title: 'a negative subagent depth',
      agentPresetDefinition: { session: { limits: { 'subagent-depth': -1 } } },
      path: ['session', 'limits', 'subagent-depth'],
      code: 'too_small'
    },
    {
      title: 'a step limit of 0',
      agentPresetDefinition: { step: { limits: { 'input-token-count': 0 } } },
      path: ['step', 'limits', 'input-token-count'],
      code: 'too_small'
    },
    {
      title: 'a tool call limit of 0',
      agentPresetDefinition: { toolCall: { limits: { 'tool-result-token-count': 0 } } },
      path: ['toolCall', 'limits', 'tool-result-token-count'],
      code: 'too_small'
    },
    {
      title: 'a threshold ratio of the warning of 0',
      agentPresetDefinition: {
        session: { notices: { 'warn-before-stop': { thresholdRatio: 0 } } }
      },
      path: ['session', 'notices', 'warn-before-stop', 'thresholdRatio'],
      code: 'too_small'
    },
    {
      title: 'a threshold ratio of the warning of 1',
      agentPresetDefinition: {
        session: { notices: { 'warn-before-stop': { thresholdRatio: 1 } } }
      },
      path: ['session', 'notices', 'warn-before-stop', 'thresholdRatio'],
      code: 'too_big'
    },
    {
      title: 'a threshold ratio of the warning given in percent',
      agentPresetDefinition: {
        session: { notices: { 'warn-before-stop': { thresholdRatio: 90 } } }
      },
      path: ['session', 'notices', 'warn-before-stop', 'thresholdRatio'],
      code: 'too_big'
    },
    {
      title: 'a threshold ratio of the compaction of 0',
      agentPresetDefinition: { session: { compaction: { thresholdRatio: 0 } } },
      path: ['session', 'compaction', 'thresholdRatio'],
      code: 'too_small'
    },
    {
      title: 'a threshold ratio of the compaction of 1',
      agentPresetDefinition: { session: { compaction: { thresholdRatio: 1 } } },
      path: ['session', 'compaction', 'thresholdRatio'],
      code: 'too_big'
    },
    {
      title: 'no reserved steps',
      agentPresetDefinition: {
        session: { notices: { 'write-handover': { reservedAgentStepCount: 0 } } }
      },
      path: ['session', 'notices', 'write-handover', 'reservedAgentStepCount'],
      code: 'too_small'
    },
    {
      title: 'reserved steps with a fraction',
      agentPresetDefinition: {
        session: { notices: { 'write-handover': { reservedAgentStepCount: 1.5 } } }
      },
      path: ['session', 'notices', 'write-handover', 'reservedAgentStepCount'],
      code: 'invalid_type'
    },
    {
      title: 'a checkpoint interval of 0',
      agentPresetDefinition: {
        session: {
          notices: { 'update-checkpoint': { intervalByLimit: { 'agent-step-count': 0 } } }
        }
      },
      path: ['session', 'notices', 'update-checkpoint', 'intervalByLimit', 'agent-step-count'],
      code: 'too_small'
    },
    {
      title: 'a negative temperature',
      agentPresetDefinition: { model: { temperature: -0.1 } },
      path: ['model', 'temperature'],
      code: 'too_small'
    },
    {
      title: 'an empty model name',
      agentPresetDefinition: { model: { name: '' } },
      path: ['model', 'name'],
      code: 'too_small'
    },
    {
      title: 'an empty fallback model name',
      agentPresetDefinition: { model: { fallbackNames: [''] } },
      path: ['model', 'fallbackNames', 0],
      code: 'too_small'
    }
  ])('rejects $title in an agent preset', ({ agentPresetDefinition, path, code }) => {
    const config = buildConfigOfAgentPreset(agentPresetDefinition)

    expect(findConfigProblems(config)).toStrictEqual([
      { path: [...AGENT_PRESET_PATH, ...path], code }
    ])
  })

  it.each([
    {
      title: 'an unknown role',
      agentPresetDefinition: { role: 'tester' },
      path: ['role'],
      code: 'invalid_value'
    },
    {
      title: 'an unknown specialization',
      agentPresetDefinition: { specialization: 'mobile' },
      path: ['specialization'],
      code: 'invalid_value'
    },
    {
      title: 'an unknown model tier',
      agentPresetDefinition: { model: { tier: 'cheap' } },
      path: ['model', 'tier'],
      code: 'invalid_value'
    },
    {
      title: 'an unknown model effort',
      agentPresetDefinition: { model: { effort: 'maximum' } },
      path: ['model', 'effort'],
      code: 'invalid_value'
    },
    {
      title: 'an unknown tool',
      agentPresetDefinition: { tools: ['delete-document'] },
      path: ['tools', 0],
      code: 'invalid_value'
    },
    {
      title: 'an unknown capability',
      agentPresetDefinition: { capabilities: ['use-network'] },
      path: ['capabilities', 0],
      code: 'invalid_value'
    },
    {
      title: 'the reference as a written document kind',
      agentPresetDefinition: { writtenDocumentKinds: ['reference'] },
      path: ['writtenDocumentKinds', 0],
      code: 'invalid_value'
    },
    {
      title: 'a stop effect of another scope',
      agentPresetDefinition: { session: { limitStopEffects: { duration: 'truncate-answer' } } },
      path: ['session', 'limitStopEffects', 'duration'],
      code: 'invalid_value'
    },
    {
      title: 'a limit of another scope',
      agentPresetDefinition: { session: { limits: { 'input-token-count': 1000 } } },
      path: ['session', 'limits', 'input-token-count'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a misspelled key',
      agentPresetDefinition: { session: { limts: {} } },
      path: ['session', 'limts'],
      code: 'unrecognized_keys'
    },
    {
      title: 'tools that are not a list',
      agentPresetDefinition: { tools: 'finish-document' },
      path: ['tools'],
      code: 'invalid_type'
    }
  ])('rejects $title in an agent preset', ({ agentPresetDefinition, path, code }) => {
    const config = buildConfigOfAgentPreset(agentPresetDefinition)

    expect(findConfigProblems(config)).toStrictEqual([
      { path: [...AGENT_PRESET_PATH, ...path], code }
    ])
  })

  it('rejects an agent preset without a role', () => {
    const config = { agentPresets: { developer: {} } }

    expect(findConfigProblems(config)).toStrictEqual([
      { path: ['agentPresets', 'developer', 'role'], code: 'invalid_value' }
    ])
  })

  it.each([
    {
      title: 'a misspelled key of the config',
      config: { outputDirectroy: 'presets' },
      path: ['outputDirectroy'],
      code: 'unrecognized_keys'
    },
    {
      title: 'an output directory that is not a text',
      config: { outputDirectory: 42 },
      path: ['outputDirectory'],
      code: 'invalid_type'
    },
    {
      title: 'a key with the value undefined',
      config: { outputDirectory: undefined },
      path: ['outputDirectory'],
      code: 'invalid_type'
    },
    {
      title: 'a number outside its range in a role preset',
      config: { rolePresets: { reviewer: { session: { limits: { duration: 0 } } } } },
      path: ['rolePresets', 'reviewer', 'session', 'limits', 'duration'],
      code: 'too_small'
    },
    {
      title: 'a role in a role preset',
      config: { rolePresets: { reviewer: { role: 'developer' } } },
      path: ['rolePresets', 'reviewer', 'role'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a role preset of an unknown role',
      config: { rolePresets: { tester: {} } },
      path: ['rolePresets', 'tester'],
      code: 'unrecognized_keys'
    },
    {
      title: 'an empty model name of a tier',
      config: { buildOptions: { modelNameByTier: { strong: '' } } },
      path: ['buildOptions', 'modelNameByTier', 'strong'],
      code: 'too_small'
    },
    {
      title: 'instructions that are not a text',
      config: { buildOptions: { roleInstructions: { developer: 5 } } },
      path: ['buildOptions', 'roleInstructions', 'developer'],
      code: 'invalid_type'
    },
    {
      title: 'instructions of an unknown role',
      config: { buildOptions: { roleInstructions: { tester: 'Custom instructions.' } } },
      path: ['buildOptions', 'roleInstructions', 'tester'],
      code: 'unrecognized_keys'
    },
    {
      title: 'the document kind forms in the build options',
      config: { buildOptions: { documentKindForms: {} } },
      path: ['buildOptions', 'documentKindForms'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a form of the reference',
      config: { documentKindForms: { reference: { purpose: 'A custom purpose.' } } },
      path: ['documentKindForms', 'reference'],
      code: 'unrecognized_keys'
    },
    {
      title: 'sections with the value undefined',
      config: { documentKindForms: { report: { sections: undefined } } },
      path: ['documentKindForms', 'report', 'sections'],
      code: 'invalid_type'
    },
    {
      title: 'a section without instructions',
      config: {
        documentKindForms: { report: { sections: [{ heading: 'Summary', isRequired: true }] } }
      },
      path: ['documentKindForms', 'report', 'sections', 0, 'instructions'],
      code: 'invalid_type'
    },
    {
      title: 'a section whose requirement is not a boolean',
      config: {
        documentKindForms: {
          report: {
            sections: [{ heading: 'Summary', isRequired: 'yes', instructions: 'Sum the work up.' }]
          }
        }
      },
      path: ['documentKindForms', 'report', 'sections', 0, 'isRequired'],
      code: 'invalid_type'
    }
  ])('rejects $title', ({ config, path, code }) => {
    expect(findConfigProblems(config)).toStrictEqual([{ path, code }])
  })

  it.each([
    { agentPresetName: '../secrets' },
    { agentPresetName: 'nested/reviewer' },
    { agentPresetName: 'Reviewer' },
    { agentPresetName: 'strict reviewer' },
    { agentPresetName: 'strict.reviewer' },
    { agentPresetName: 'reviewer-' },
    { agentPresetName: '' }
  ])(
    'rejects the name "$agentPresetName" of an agent preset that is not in kebab case',
    ({ agentPresetName }) => {
      const config = { agentPresets: { [agentPresetName]: { role: 'reviewer' } } }

      expect(findConfigProblems(config)).toStrictEqual([
        { path: ['agentPresets', agentPresetName], code: 'invalid_key' }
      ])
    }
  )

  it('accepts a name of an agent preset in kebab case with digits', () => {
    const config = { agentPresets: { 'frontend-developer-2': { role: 'developer' } } }

    expect(catchConfigError(config)).toBeNull()
  })

  it.each([
    {
      title: 'an empty heading',
      sectionHeadings: [''],
      wrongSectionIndex: 0,
      code: 'invalid_format'
    },
    {
      title: 'a heading of two lines',
      sectionHeadings: ['Two\nlines'],
      wrongSectionIndex: 0,
      code: 'invalid_format'
    },
    {
      title: 'a heading with a space after it',
      sectionHeadings: ['Summary '],
      wrongSectionIndex: 0,
      code: 'invalid_format'
    },
    {
      title: 'a repeated heading',
      sectionHeadings: ['Summary', 'Risks', 'Summary'],
      wrongSectionIndex: 2,
      code: 'custom'
    }
  ])('rejects $title in a document kind form', ({ sectionHeadings, wrongSectionIndex, code }) => {
    const config = {
      documentKindForms: {
        report: {
          sections: sectionHeadings.map((heading) => ({
            heading,
            isRequired: true,
            instructions: 'Anything.'
          }))
        }
      }
    }

    expect(findConfigProblems(config)).toStrictEqual([
      { path: ['documentKindForms', 'report', 'sections', wrongSectionIndex, 'heading'], code }
    ])
  })

  it.each([
    {
      title: 'a limit of a cycle that is switched off',
      config: buildConfigOfPipelineCycle({ limits: { 'round-count': null } })
    },
    {
      title: 'one round as the maximum of a cycle',
      config: buildConfigOfPipelineCycle({ limits: { 'round-count': 1 } })
    },
    {
      title: 'a session task of a step for the later rounds only',
      config: buildConfigOfPipelineSteps({
        review: {
          ...DEVELOP_REVIEW_STEP_DEFINITION,
          sessionTask: { laterRound: 'Check that the work resolves each finding.' }
        }
      })
    }
  ])('accepts $title', ({ config }) => {
    expect(catchConfigError(config)).toBeNull()
  })

  it.each([
    {
      title: 'a pipeline without cycles',
      config: buildConfigOfPipelinePreset({ cycles: [] }),
      path: ['cycles'],
      code: 'too_small'
    },
    {
      title: 'a limit of the pipeline of 0',
      config: buildConfigOfPipelinePreset({ limits: { cost: 0 } }),
      path: ['limits', 'cost'],
      code: 'too_small'
    },
    {
      title: 'the round count among the limits of the pipeline',
      config: buildConfigOfPipelinePreset({ limits: { 'round-count': 3 } }),
      path: ['limits', 'round-count'],
      code: 'unrecognized_keys'
    },
    {
      title: 'an unknown stop effect of a limit of the pipeline',
      config: buildConfigOfPipelinePreset({ limitStopEffects: { duration: 'end-after-task' } }),
      path: ['limitStopEffects', 'duration'],
      code: 'invalid_value'
    },
    {
      title: 'a misspelled key of the pipeline',
      config: buildConfigOfPipelinePreset({ limts: { cost: 1 } }),
      path: ['limts'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a cycle without a name',
      config: buildConfigOfPipelinePreset({ cycles: [{ round: DEVELOP_ROUND_DEFINITION }] }),
      path: ['cycles', 0, 'name'],
      code: 'invalid_type'
    },
    {
      title: 'a limit of a cycle of 0',
      config: buildConfigOfPipelineCycle({ limits: { 'round-count': 0 } }),
      path: ['cycles', 0, 'limits', 'round-count'],
      code: 'too_small'
    },
    {
      title: 'the agent session count among the limits of a cycle',
      config: buildConfigOfPipelineCycle({ limits: { 'agent-session-count': 4 } }),
      path: ['cycles', 0, 'limits', 'agent-session-count'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a stop effect of the pipeline for a limit of a cycle',
      config: buildConfigOfPipelineCycle({
        limitStopEffects: { 'round-count': 'end-after-cycle' }
      }),
      path: ['cycles', 0, 'limitStopEffects', 'round-count'],
      code: 'invalid_value'
    },
    {
      title: 'a given document of an unknown step kind',
      config: buildConfigOfPipelineCycle({
        givenDocuments: [{ cycleName: 'design', stepKind: 'test' }]
      }),
      path: ['cycles', 0, 'givenDocuments', 0, 'stepKind'],
      code: 'invalid_value'
    },
    {
      title: 'a given document without the name of its cycle',
      config: buildConfigOfPipelineCycle({ givenDocuments: [{ stepKind: 'work' }] }),
      path: ['cycles', 0, 'givenDocuments', 0, 'cycleName'],
      code: 'invalid_type'
    },
    {
      title: 'a limit of a round of 0',
      config: buildConfigOfPipelineRound({ limits: { duration: 0 } }),
      path: ['cycles', 0, 'round', 'limits', 'duration'],
      code: 'too_small'
    },
    {
      title: 'the round count among the limits of a round',
      config: buildConfigOfPipelineRound({ limits: { 'round-count': 1 } }),
      path: ['cycles', 0, 'round', 'limits', 'round-count'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a stop effect of a cycle for a limit of a round',
      config: buildConfigOfPipelineRound({ limitStopEffects: { cost: 'end-after-round' } }),
      path: ['cycles', 0, 'round', 'limitStopEffects', 'cost'],
      code: 'invalid_value'
    },
    {
      title: 'a round without the review step',
      config: buildConfigOfPipelineRound({ steps: { work: DEVELOP_WORK_STEP_DEFINITION } }),
      path: ['cycles', 0, 'round', 'steps', 'review'],
      code: 'invalid_type'
    },
    {
      title: 'a step of an unknown kind',
      config: buildConfigOfPipelineSteps({ test: DEVELOP_REVIEW_STEP_DEFINITION }),
      path: ['cycles', 0, 'round', 'steps', 'test'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a limit of a step of 0',
      config: buildConfigOfPipelineSteps({
        work: { ...DEVELOP_WORK_STEP_DEFINITION, limits: { 'agent-session-count': 0 } }
      }),
      path: ['cycles', 0, 'round', 'steps', 'work', 'limits', 'agent-session-count'],
      code: 'too_small'
    },
    {
      title: 'the round count among the limits of a step',
      config: buildConfigOfPipelineSteps({
        review: { ...DEVELOP_REVIEW_STEP_DEFINITION, limits: { 'round-count': 1 } }
      }),
      path: ['cycles', 0, 'round', 'steps', 'review', 'limits', 'round-count'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a stop effect of a round for a limit of a step',
      config: buildConfigOfPipelineSteps({
        review: {
          ...DEVELOP_REVIEW_STEP_DEFINITION,
          limitStopEffects: { cost: 'end-after-pipeline-step' }
        }
      }),
      path: ['cycles', 0, 'round', 'steps', 'review', 'limitStopEffects', 'cost'],
      code: 'invalid_value'
    },
    {
      title: 'a step without an agent preset',
      config: buildConfigOfPipelineSteps({ review: {} }),
      path: ['cycles', 0, 'round', 'steps', 'review', 'agentPresetName'],
      code: 'invalid_type'
    },
    {
      title: 'a work step without the kind of its result',
      config: buildConfigOfPipelineSteps({ work: { agentPresetName: 'developer' } }),
      path: ['cycles', 0, 'round', 'steps', 'work', 'resultDocumentKind'],
      code: 'invalid_value'
    },
    {
      title: 'the reference as the result of the work step',
      config: buildConfigOfPipelineSteps({
        work: { ...DEVELOP_WORK_STEP_DEFINITION, resultDocumentKind: 'reference' }
      }),
      path: ['cycles', 0, 'round', 'steps', 'work', 'resultDocumentKind'],
      code: 'invalid_value'
    },
    {
      title: 'a kind of the result of the review step',
      config: buildConfigOfPipelineSteps({
        review: { ...DEVELOP_REVIEW_STEP_DEFINITION, resultDocumentKind: 'findings' }
      }),
      path: ['cycles', 0, 'round', 'steps', 'review', 'resultDocumentKind'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a misspelled key of the work step',
      config: buildConfigOfPipelineSteps({
        work: { ...DEVELOP_WORK_STEP_DEFINITION, limts: { cost: 1 } }
      }),
      path: ['cycles', 0, 'round', 'steps', 'work', 'limts'],
      code: 'unrecognized_keys'
    },
    {
      title: 'an empty session task of a step',
      config: buildConfigOfPipelineSteps({
        review: { ...DEVELOP_REVIEW_STEP_DEFINITION, sessionTask: { firstRound: '' } }
      }),
      path: ['cycles', 0, 'round', 'steps', 'review', 'sessionTask', 'firstRound'],
      code: 'too_small'
    },
    {
      title: 'a session task of a step that is not a text',
      config: buildConfigOfPipelineSteps({
        work: { ...DEVELOP_WORK_STEP_DEFINITION, sessionTask: { laterRound: 2 } }
      }),
      path: ['cycles', 0, 'round', 'steps', 'work', 'sessionTask', 'laterRound'],
      code: 'invalid_type'
    },
    {
      title: 'a session task of a step for an unknown round',
      config: buildConfigOfPipelineSteps({
        work: { ...DEVELOP_WORK_STEP_DEFINITION, sessionTask: { lastRound: 'Finish the work.' } }
      }),
      path: ['cycles', 0, 'round', 'steps', 'work', 'sessionTask', 'lastRound'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a session task of a step given as one text for every round',
      config: buildConfigOfPipelineSteps({
        review: { ...DEVELOP_REVIEW_STEP_DEFINITION, sessionTask: 'Review the work.' }
      }),
      path: ['cycles', 0, 'round', 'steps', 'review', 'sessionTask'],
      code: 'invalid_type'
    }
  ])('rejects $title in a pipeline preset', ({ config, path, code }) => {
    expect(findConfigProblems(config)).toStrictEqual([
      { path: [...PIPELINE_PRESET_PATH, ...path], code }
    ])
  })

  it.each([
    { pipelinePresetName: '../develop' },
    { pipelinePresetName: 'Develop-and-review' },
    { pipelinePresetName: 'develop and review' },
    { pipelinePresetName: '' }
  ])(
    'rejects the name "$pipelinePresetName" of a pipeline preset that is not in kebab case',
    ({ pipelinePresetName }) => {
      const config = {
        pipelinePresets: { [pipelinePresetName]: DEVELOP_PIPELINE_PRESET_DEFINITION }
      }

      expect(findConfigProblems(config)).toStrictEqual([
        { path: ['pipelinePresets', pipelinePresetName], code: 'invalid_key' }
      ])
    }
  )

  it('accepts a name of a pipeline preset in kebab case with digits', () => {
    const config = {
      pipelinePresets: { 'develop-and-review-2': DEVELOP_PIPELINE_PRESET_DEFINITION }
    }

    expect(catchConfigError(config)).toBeNull()
  })

  it('reports every unknown key as a problem of its own', () => {
    const config = { outputDirectroy: 'presets', agentPresest: {} }

    expect(findConfigProblems(config)).toStrictEqual([
      { path: ['outputDirectroy'], code: 'unrecognized_keys' },
      { path: ['agentPresest'], code: 'unrecognized_keys' }
    ])
  })

  it('reports the problems of different parts of the config together', () => {
    const config = {
      outputDirectory: 42,
      agentPresets: {
        developer: { role: 'developer', session: { compaction: { thresholdRatio: 90 } } }
      }
    }

    const configProblems = findConfigProblems(config)

    expect(configProblems).toHaveLength(2)
    expect(configProblems).toContainEqual({ path: ['outputDirectory'], code: 'invalid_type' })
    expect(configProblems).toContainEqual({
      path: ['agentPresets', 'developer', 'session', 'compaction', 'thresholdRatio'],
      code: 'too_big'
    })
  })
})

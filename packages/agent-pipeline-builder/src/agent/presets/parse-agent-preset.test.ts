import { describe, expect, it } from 'vitest'

import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { AGENT_ROLES } from '../roles/agent-roles.js'

import { buildAgentPreset } from './build-agent-preset.js'
import { parseAgentPreset } from './parse-agent-preset.js'

const REVIEWER_PRESET = buildAgentPreset({ role: 'reviewer' })

function readStoredValue(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value))
}

function omitKey(
  record: Readonly<Record<string, unknown>>,
  omittedKey: string
): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).filter(([key]) => key !== omittedKey))
}

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }

  return null
}

function findPresetProblems(value: unknown): unknown {
  const error = catchError(() => parseAgentPreset(value))

  if (error instanceof AgentPipelineBuilderError) {
    return error.problems.map(({ path, code }) => ({ path, code }))
  }

  return error
}

describe('parseAgentPreset', () => {
  it.each(AGENT_ROLES.map((role) => ({ role })))(
    'returns the stored preset of the $role as it was built',
    ({ role }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(parseAgentPreset(readStoredValue(agentPreset))).toStrictEqual(agentPreset)
    }
  )

  it('returns a stored preset that sets every part as it was built', () => {
    const agentPreset = buildAgentPreset(
      {
        role: 'developer',
        specialization: 'frontend',
        model: {
          name: 'main-model',
          tier: 'strong',
          fallbackNames: ['fallback-model'],
          effort: 'high',
          temperature: 0.2
        },
        tools: ['finish-document', 'submit-verdict'],
        capabilities: ['read-files', 'write-files', 'run-commands'],
        writtenDocumentKinds: ['report', 'handover', 'findings'],
        session: {
          limits: {
            duration: 3_600_000,
            'token-count': 5_000_000,
            cost: 20_000_000,
            'agent-step-count': 200,
            'tool-call-count': 500,
            'repeated-agent-step-count': 4,
            'subagent-depth': 0
          },
          limitStopEffects: { duration: 'end-after-agent-step' },
          notices: {
            'warn-before-stop': { thresholdRatio: 0.8 },
            'update-checkpoint': { intervalByLimit: { 'agent-step-count': 10 } },
            'write-handover': { reservedAgentStepCount: 5 }
          },
          compaction: { thresholdRatio: 0.7 }
        },
        step: {
          limits: {
            duration: 600_000,
            'token-count': 400_000,
            cost: 2_000_000,
            'tool-call-count': 20,
            'input-token-count': 200_000,
            'output-token-count': 16_000
          }
        },
        toolCall: {
          limits: {
            duration: 120_000,
            'token-count': 100_000,
            cost: 500_000,
            'tool-result-token-count': 20_000
          }
        }
      },
      { modelNameByTier: { strong: 'strong-model' } }
    )

    expect(parseAgentPreset(readStoredValue(agentPreset))).toStrictEqual(agentPreset)
  })

  it('returns a stored preset with every notice and the compaction switched off', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      session: {
        notices: { 'warn-before-stop': null, 'update-checkpoint': null, 'write-handover': null },
        compaction: null
      }
    })

    expect(parseAgentPreset(readStoredValue(agentPreset))).toStrictEqual(agentPreset)
  })

  it('rejects a value that is not a preset with the code of the error and no details', () => {
    expect(catchError(() => parseAgentPreset({}))).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'invalid-agent-preset',
      details: {}
    })
  })

  it('keeps the given details in the error', () => {
    const error = catchError(() => parseAgentPreset({}, { filePath: 'agents/reviewer.json' }))

    expect(error).toMatchObject({
      code: 'invalid-agent-preset',
      details: { filePath: 'agents/reviewer.json' }
    })
  })

  it.each([
    { title: 'a number', value: 5 },
    { title: 'a text', value: 'text' },
    { title: 'null', value: null },
    { title: 'a list', value: [] }
  ])('rejects $title', ({ value }) => {
    expect(findPresetProblems(value)).toStrictEqual([{ path: [], code: 'invalid_type' }])
  })

  it('rejects a preset without its capabilities, as an older builder wrote it', () => {
    const storedPreset = omitKey(REVIEWER_PRESET, 'capabilities')

    expect(findPresetProblems(storedPreset)).toStrictEqual([
      { path: ['capabilities'], code: 'invalid_type' }
    ])
  })

  it('rejects a preset with its tools as names, as an older builder wrote it', () => {
    const storedPreset = { ...REVIEWER_PRESET, tools: ['finish-document', 'submit-verdict'] }

    expect(findPresetProblems(storedPreset)).toStrictEqual([
      { path: ['tools', 0], code: 'invalid_type' },
      { path: ['tools', 1], code: 'invalid_type' }
    ])
  })

  it('rejects a preset with a field that the builder does not write', () => {
    const storedPreset = { ...REVIEWER_PRESET, readDocumentKinds: [] }

    expect(findPresetProblems(storedPreset)).toStrictEqual([
      { path: ['readDocumentKinds'], code: 'unrecognized_keys' }
    ])
  })

  it.each([
    {
      title: 'an unknown role',
      changedFields: { role: 'tester' },
      path: ['role'],
      code: 'invalid_value'
    },
    {
      title: 'a specialization that is left out instead of null',
      changedFields: { specialization: undefined },
      path: ['specialization'],
      code: 'invalid_value'
    },
    {
      title: 'an unknown capability',
      changedFields: { capabilities: ['use-network'] },
      path: ['capabilities', 0],
      code: 'invalid_value'
    },
    {
      title: 'the reference as a written document kind',
      changedFields: { writtenDocumentKinds: ['reference'] },
      path: ['writtenDocumentKinds', 0],
      code: 'invalid_value'
    },
    {
      title: 'instructions that are not a text',
      changedFields: { instructions: null },
      path: ['instructions'],
      code: 'invalid_type'
    },
    {
      title: 'a model without its fallback names',
      changedFields: { model: omitKey(REVIEWER_PRESET.model, 'fallbackNames') },
      path: ['model', 'fallbackNames'],
      code: 'invalid_type'
    },
    {
      title: 'a session without the setting of one limit',
      changedFields: {
        session: {
          ...REVIEWER_PRESET.session,
          limits: omitKey(REVIEWER_PRESET.session.limits, 'duration')
        }
      },
      path: ['session', 'limits', 'duration'],
      code: 'invalid_type'
    },
    {
      title: 'a session with a limit of another scope',
      changedFields: {
        session: {
          ...REVIEWER_PRESET.session,
          limits: { ...REVIEWER_PRESET.session.limits, 'input-token-count': null }
        }
      },
      path: ['session', 'limits', 'input-token-count'],
      code: 'unrecognized_keys'
    },
    {
      title: 'a negative maximum of a limit',
      changedFields: {
        step: {
          limits: {
            ...REVIEWER_PRESET.step.limits,
            'input-token-count': { maximum: -1, unit: 'token', stopEffect: 'interrupt' }
          }
        }
      },
      path: ['step', 'limits', 'input-token-count', 'maximum'],
      code: 'too_small'
    },
    {
      title: 'an unknown unit of a limit',
      changedFields: {
        step: {
          limits: {
            ...REVIEWER_PRESET.step.limits,
            'input-token-count': { maximum: 1000, unit: 'word', stopEffect: 'interrupt' }
          }
        }
      },
      path: ['step', 'limits', 'input-token-count', 'unit'],
      code: 'invalid_value'
    },
    {
      title: 'a stop effect of another scope',
      changedFields: {
        toolCall: {
          limits: {
            ...REVIEWER_PRESET.toolCall.limits,
            duration: { maximum: 1000, unit: 'millisecond', stopEffect: 'truncate-answer' }
          }
        }
      },
      path: ['toolCall', 'limits', 'duration', 'stopEffect'],
      code: 'invalid_value'
    },
    {
      title: 'a session without its compaction',
      changedFields: { session: omitKey(REVIEWER_PRESET.session, 'compaction') },
      path: ['session', 'compaction'],
      code: 'invalid_type'
    },
    {
      title: 'a session without one of its notices',
      changedFields: {
        session: {
          ...REVIEWER_PRESET.session,
          notices: omitKey(REVIEWER_PRESET.session.notices, 'write-handover')
        }
      },
      path: ['session', 'notices', 'write-handover'],
      code: 'invalid_type'
    },
    {
      title: 'a threshold with a fraction',
      changedFields: {
        session: { ...REVIEWER_PRESET.session, compaction: { threshold: 0.9, instructions: null } }
      },
      path: ['session', 'compaction', 'threshold'],
      code: 'invalid_type'
    }
  ])('rejects a preset with $title', ({ changedFields, path, code }) => {
    const storedPreset = { ...REVIEWER_PRESET, ...changedFields }

    expect(findPresetProblems(storedPreset)).toStrictEqual([{ path, code }])
  })

  it.each([
    {
      title: 'an unknown name',
      changedFields: { name: 'delete-document' },
      path: ['name'],
      code: 'invalid_value'
    },
    {
      title: 'no description',
      changedFields: { description: undefined },
      path: ['description'],
      code: 'invalid_type'
    },
    {
      title: 'an input schema that is not of an object',
      changedFields: {
        inputSchema: { type: 'string', properties: {}, required: [], additionalProperties: false }
      },
      path: ['inputSchema', 'type'],
      code: 'invalid_value'
    },
    {
      title: 'an input schema that allows other properties',
      changedFields: {
        inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: true }
      },
      path: ['inputSchema', 'additionalProperties'],
      code: 'invalid_value'
    },
    {
      title: 'a property of a kind that the builder does not write',
      changedFields: {
        inputSchema: {
          type: 'object',
          properties: { count: { type: 'number', description: 'A count.' } },
          required: ['count'],
          additionalProperties: false
        }
      },
      path: ['inputSchema', 'properties', 'count', 'type'],
      code: 'invalid_union'
    }
  ])('rejects a preset whose tool has $title', ({ changedFields, path, code }) => {
    const storedPreset = {
      ...REVIEWER_PRESET,
      tools: [{ ...REVIEWER_PRESET.tools[0], ...changedFields }]
    }

    expect(findPresetProblems(storedPreset)).toStrictEqual([{ path: ['tools', 0, ...path], code }])
  })

  it('reports the problems of different parts of the preset together', () => {
    const storedPreset = { ...omitKey(REVIEWER_PRESET, 'capabilities'), role: 'tester' }

    const presetProblems = findPresetProblems(storedPreset)

    expect(presetProblems).toHaveLength(2)
    expect(presetProblems).toContainEqual({ path: ['role'], code: 'invalid_value' })
    expect(presetProblems).toContainEqual({ path: ['capabilities'], code: 'invalid_type' })
  })
})

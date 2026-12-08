import { describe, expect, it } from 'vitest'

import { AGENT_DOCUMENT_KINDS_BY_ROLE } from '../../agent-document/relations/agent-document-kind-by-role.js'
import { AGENT_LIMITS_BY_SCOPE } from '../../agent-limit/relations/agent-limit-by-scope.js'
import { AGENT_LIMIT_UNIT_BY_LIMIT } from '../../agent-limit/relations/agent-limit-unit-by-limit.js'
import { AGENT_ROLE_DESCRIPTIONS } from '../../agent-role/dictionaries/agent-role-description.js'
import { AGENT_SPECIALIZATION_DESCRIPTIONS } from '../../agent-specialization/dictionaries/agent-specialization-description.js'
import { AGENT_SPECIALIZATIONS_BY_ROLE } from '../../agent-specialization/relations/agent-specialization-by-role.js'
import { AgentPresetDefinitionError } from '../errors/agent-preset-definition-error.js'
import type { TAgentPresetDefinition } from '../types/agent-preset.types.js'

import { buildAgentPreset } from './build-agent-preset.js'

function createDefinitionWithLimitRules(
  limitRules: NonNullable<TAgentPresetDefinition['limitRules']>
): TAgentPresetDefinition {
  return {
    name: 'backend-developer',
    role: 'developer',
    specializations: ['backend'],
    model: 'anthropic/claude-sonnet-5-5',
    limitRules
  }
}

function createDefinitionWithFailureRules(
  failureRules: NonNullable<TAgentPresetDefinition['failureRules']>
): TAgentPresetDefinition {
  return {
    name: 'backend-developer',
    role: 'developer',
    specializations: ['backend'],
    model: 'anthropic/claude-sonnet-5-5',
    failureRules
  }
}

describe('buildAgentPreset', () => {
  it('keeps the name, the role and the model of the definition', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5'
    })

    expect(preset).toMatchObject({
      name: 'backend-developer',
      role: 'developer',
      model: 'anthropic/claude-sonnet-5-5'
    })
  })

  it('describes the role', () => {
    const preset = buildAgentPreset({
      name: 'code-reviewer',
      role: 'reviewer',
      specializations: [],
      model: 'anthropic/claude-opus-5-5'
    })

    expect(preset.roleDescription).toBe(AGENT_ROLE_DESCRIPTIONS.reviewer)
  })

  it('describes every specialization in the order of the definition', () => {
    const preset = buildAgentPreset({
      name: 'fullstack-developer',
      role: 'developer',
      specializations: ['frontend', 'backend'],
      model: 'anthropic/claude-sonnet-5-5'
    })

    expect(preset.specializations).toEqual([
      { specialization: 'frontend', description: AGENT_SPECIALIZATION_DESCRIPTIONS.frontend },
      { specialization: 'backend', description: AGENT_SPECIALIZATION_DESCRIPTIONS.backend }
    ])
  })

  it('keeps the settings of the definition', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      settings: {
        effort: 'high',
        thinkingDisplay: 'summarized',
        canCallToolsInParallel: true,
        promptCacheLifetimeMinutes: 60
      }
    })

    expect(preset.settings).toEqual({
      effort: 'high',
      thinkingDisplay: 'summarized',
      canCallToolsInParallel: true,
      promptCacheLifetimeMinutes: 60
    })
  })

  it('gives a preset without settings an empty set of settings', () => {
    const preset = buildAgentPreset({
      name: 'code-reviewer',
      role: 'reviewer',
      specializations: [],
      model: 'anthropic/claude-opus-5-5'
    })

    expect(preset.settings).toEqual({})
  })

  it('keeps the limit rules of the definition in their order', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      limitRules: [
        {
          scope: 'session',
          limit: 'token-count',
          value: 200_000,
          effect: 'end-after-current',
          mode: 'pause'
        },
        {
          scope: 'tool',
          limit: 'duration',
          value: 120_000,
          effect: 'interrupt-current',
          mode: 'stop'
        }
      ]
    })

    expect(preset.limitRules).toMatchObject([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'pause'
      },
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'stop'
      }
    ])
  })

  it('adds to a limit rule the unit of its limit', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      limitRules: [
        {
          scope: 'session',
          limit: 'cost',
          value: 2_000_000,
          effect: 'end-after-current',
          mode: 'stop'
        }
      ]
    })

    expect(preset.limitRules).toMatchObject([
      { limit: 'cost', value: 2_000_000, unit: AGENT_LIMIT_UNIT_BY_LIMIT.cost }
    ])
  })

  it('adds to a stop handler the phase in which it runs', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      limitRules: [
        {
          scope: 'session',
          limit: 'token-count',
          value: 200_000,
          effect: 'end-after-current',
          mode: 'stop',
          stopHandlers: [
            { handler: 'record-stop' },
            { handler: 'write-handover' },
            { handler: 'drop-incomplete-action' }
          ]
        }
      ]
    })

    expect(preset.limitRules[0]?.stopHandlers).toEqual([
      { handler: 'record-stop', phase: 'closing' },
      { handler: 'write-handover', phase: 'completion' },
      { handler: 'drop-incomplete-action', phase: 'execution' }
    ])
  })

  it('keeps the parameter of a handler', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        stopHandlers: [{ handler: 'let-running-action-finish', gracePeriodMilliseconds: 30_000 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.stopHandlers).toEqual([
      { handler: 'let-running-action-finish', phase: 'execution', gracePeriodMilliseconds: 30_000 }
    ])
  })

  it('keeps the maximum retry count of a retry', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'stop',
        afterStopHandlers: [{ handler: 'retry', maximumRetryCount: 3 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.afterStopHandlers).toEqual([
      { handler: 'retry', maximumRetryCount: 3, runCondition: 'retries-remain' }
    ])
  })

  it('marks the handlers after the stop with the conditions on which they run', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        afterStopHandlers: [
          { handler: 'check-consistency' },
          { handler: 'retry', maximumRetryCount: 2 },
          { handler: 'escalate' }
        ]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.afterStopHandlers).toEqual([
      { handler: 'check-consistency', runCondition: 'always' },
      { handler: 'retry', maximumRetryCount: 2, runCondition: 'retries-remain' },
      { handler: 'escalate', runCondition: 'retries-exhausted' }
    ])
  })

  it('keeps the handlers that run after the stop in their order', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      limitRules: [
        {
          scope: 'session',
          limit: 'token-count',
          value: 200_000,
          effect: 'end-after-current',
          mode: 'stop',
          afterStopHandlers: [
            { handler: 'start-next-from-handover' },
            { handler: 'check-consistency' }
          ]
        }
      ]
    })

    expect(preset.limitRules[0]?.afterStopHandlers).toEqual([
      { handler: 'start-next-from-handover', runCondition: 'always' },
      { handler: 'check-consistency', runCondition: 'always' }
    ])
  })

  it('gives a limit rule without handlers empty lists of them', () => {
    const preset = buildAgentPreset({
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      limitRules: [
        {
          scope: 'tool',
          limit: 'duration',
          value: 120_000,
          effect: 'interrupt-current',
          mode: 'stop'
        }
      ]
    })

    expect(preset.limitRules).toMatchObject([
      { thresholdHandlers: [], intervalHandlers: [], stopHandlers: [], afterStopHandlers: [] }
    ])
  })

  it('adds to a threshold handler the phase in which it runs', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 80 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.thresholdHandlers).toMatchObject([
      { handler: 'warn-before-stop', phase: 'execution' }
    ])
  })

  it('adds to a threshold handler its threshold in the unit of the limit', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 80 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.thresholdHandlers).toMatchObject([
      { thresholdPercent: 80, thresholdValue: 160_000 }
    ])
  })

  it('rounds the threshold of a handler down to a whole unit of the limit', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'step',
        limit: 'nested-scope-count',
        value: 25,
        effect: 'skip-next',
        mode: 'stop',
        thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 90 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.thresholdHandlers).toMatchObject([{ thresholdValue: 22 }])
  })

  it('keeps the threshold handlers in their order', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'duration',
        value: 600_000,
        effect: 'end-after-current',
        mode: 'stop',
        thresholdHandlers: [
          { handler: 'warn-before-stop', thresholdPercent: 90 },
          { handler: 'warn-before-stop', thresholdPercent: 50 }
        ]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.thresholdHandlers).toMatchObject([
      { thresholdPercent: 90, thresholdValue: 540_000 },
      { thresholdPercent: 50, thresholdValue: 300_000 }
    ])
  })

  it('adds to an interval handler the phase in which it runs', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'nested-scope-count',
        value: 40,
        effect: 'end-after-current',
        mode: 'stop',
        intervalHandlers: [{ handler: 'update-checkpoint', interval: 5 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.intervalHandlers).toMatchObject([
      { handler: 'update-checkpoint', phase: 'execution' }
    ])
  })

  it('adds to an interval handler the unit of its interval', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'duration',
        value: 3_600_000,
        effect: 'end-after-current',
        mode: 'stop',
        intervalHandlers: [{ handler: 'update-checkpoint', interval: 600_000 }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.intervalHandlers).toMatchObject([
      { interval: 600_000, intervalUnit: AGENT_LIMIT_UNIT_BY_LIMIT.duration }
    ])
  })

  it('keeps the interval handlers in their order', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'nested-scope-count',
        value: 40,
        effect: 'end-after-current',
        mode: 'stop',
        intervalHandlers: [
          { handler: 'update-checkpoint', interval: 10 },
          { handler: 'update-checkpoint', interval: 5 }
        ]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.intervalHandlers).toMatchObject([
      { interval: 10 },
      { interval: 5 }
    ])
  })

  it('gives a preset without limit rules an empty list', () => {
    const preset = buildAgentPreset({
      name: 'code-reviewer',
      role: 'reviewer',
      specializations: [],
      model: 'anthropic/claude-opus-5-5'
    })

    expect(preset.limitRules).toEqual([])
  })

  it('keeps the failure rules of the definition in their order', () => {
    const definition = createDefinitionWithFailureRules([
      {
        scope: 'tool',
        afterFailureHandlers: [{ handler: 'retry', maximumRetryCount: 3 }, { handler: 'escalate' }]
      },
      {
        scope: 'session',
        afterFailureHandlers: [{ handler: 'reconstruct-handover' }, { handler: 'escalate' }]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.failureRules).toEqual([
      {
        scope: 'tool',
        afterFailureHandlers: [
          { handler: 'retry', maximumRetryCount: 3, runCondition: 'retries-remain' },
          { handler: 'escalate', runCondition: 'retries-exhausted' }
        ]
      },
      {
        scope: 'session',
        afterFailureHandlers: [
          { handler: 'reconstruct-handover', runCondition: 'always' },
          { handler: 'escalate', runCondition: 'always' }
        ]
      }
    ])
  })

  it('marks the handlers after a failure with the conditions on which they run', () => {
    const definition = createDefinitionWithFailureRules([
      {
        scope: 'step',
        afterFailureHandlers: [
          { handler: 'check-consistency' },
          { handler: 'retry', maximumRetryCount: 3 },
          { handler: 'escalate' }
        ]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.failureRules[0]?.afterFailureHandlers).toEqual([
      { handler: 'check-consistency', runCondition: 'always' },
      { handler: 'retry', maximumRetryCount: 3, runCondition: 'retries-remain' },
      { handler: 'escalate', runCondition: 'retries-exhausted' }
    ])
  })

  it('gives a preset without failure rules an empty list', () => {
    const preset = buildAgentPreset({
      name: 'code-reviewer',
      role: 'reviewer',
      specializations: [],
      model: 'anthropic/claude-opus-5-5'
    })

    expect(preset.failureRules).toEqual([])
  })

  it('gives the preset its own lists of handlers after a failure', () => {
    const afterFailureHandlers = [{ handler: 'escalate' }] as const
    const definition = createDefinitionWithFailureRules([{ scope: 'step', afterFailureHandlers }])

    const preset = buildAgentPreset(definition)

    expect(preset.failureRules[0]?.afterFailureHandlers).not.toBe(afterFailureHandlers)
  })

  it('lists the document kinds that the role reads and writes', () => {
    const preset = buildAgentPreset({
      name: 'system-architect',
      role: 'architect',
      specializations: ['backend'],
      model: 'anthropic/claude-opus-5-5'
    })

    expect(preset.documentKinds).toEqual(AGENT_DOCUMENT_KINDS_BY_ROLE.architect)
  })

  it('gives the preset its own lists of document kinds', () => {
    const preset = buildAgentPreset({
      name: 'task-manager',
      role: 'manager',
      specializations: [],
      model: 'anthropic/claude-opus-5-5'
    })

    expect(preset.documentKinds.reads).not.toBe(AGENT_DOCUMENT_KINDS_BY_ROLE.manager.reads)
    expect(preset.documentKinds.writes).not.toBe(AGENT_DOCUMENT_KINDS_BY_ROLE.manager.writes)
  })

  it('builds a limit rule that every relation allows', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'step',
        limit: 'output-token-count',
        value: 8_000,
        effect: 'truncate-current',
        mode: 'stop'
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules).toMatchObject([{ scope: 'step', effect: 'truncate-current' }])
  })

  it('rejects a limit that the scope of the rule does not have', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'cost', value: 1_000, effect: 'interrupt-current', mode: 'stop' }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'limit'],
            value: 'cost',
            allowedValues: AGENT_LIMITS_BY_SCOPE.tool
          }
        ]
      })
    )
  })

  it('rejects an effect that the scope of the rule does not allow', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'duration',
        value: 600_000,
        effect: 'truncate-current',
        mode: 'stop'
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'effect'],
            value: 'truncate-current',
            allowedValues: ['interrupt-current', 'end-after-current']
          }
        ]
      })
    )
  })

  it('rejects an effect that the limit of the rule does not allow', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'nested-scope-count',
        value: 40,
        effect: 'interrupt-current',
        mode: 'stop'
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'effect'],
            value: 'interrupt-current',
            allowedValues: ['end-after-current']
          }
        ]
      })
    )
  })

  it('rejects an effect that is listed as an exception for the scope and the limit', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'step',
        limit: 'token-count',
        value: 50_000,
        effect: 'end-after-current',
        mode: 'stop'
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'effect'],
            value: 'end-after-current',
            allowedValues: ['interrupt-current', 'truncate-current']
          }
        ]
      })
    )
  })

  it('rejects a mode that the scope of the rule does not allow', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'pause'
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'mode'],
            value: 'pause',
            allowedValues: ['stop']
          }
        ]
      })
    )
  })

  it('rejects a mode that the effect of the rule does not allow', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'duration',
        value: 600_000,
        effect: 'interrupt-current',
        mode: 'pause'
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'mode'],
            value: 'pause',
            allowedValues: ['stop']
          }
        ]
      })
    )
  })

  it('rejects a threshold handler that does not run at a threshold', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        thresholdHandlers: [
          { handler: 'warn-before-stop', thresholdPercent: 80 },
          { handler: 'record-stop', thresholdPercent: 90 }
        ]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'thresholdHandlers', 1, 'handler'],
            value: 'record-stop',
            allowedValues: ['warn-before-stop']
          }
        ]
      })
    )
  })

  it('rejects a threshold handler that the scope of the rule does not have', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'stop',
        thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 80 }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'thresholdHandlers', 0, 'handler'],
            value: 'warn-before-stop',
            allowedValues: []
          }
        ]
      })
    )
  })

  it('rejects an interval handler that does not run at an interval', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'nested-scope-count',
        value: 40,
        effect: 'end-after-current',
        mode: 'stop',
        intervalHandlers: [
          { handler: 'update-checkpoint', interval: 5 },
          { handler: 'warn-before-stop', interval: 10 }
        ]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'intervalHandlers', 1, 'handler'],
            value: 'warn-before-stop',
            allowedValues: ['update-checkpoint']
          }
        ]
      })
    )
  })

  it('rejects an interval handler that the scope of the rule does not have', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'step',
        limit: 'duration',
        value: 300_000,
        effect: 'interrupt-current',
        mode: 'stop',
        intervalHandlers: [{ handler: 'update-checkpoint', interval: 60_000 }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'intervalHandlers', 0, 'handler'],
            value: 'update-checkpoint',
            allowedValues: []
          }
        ]
      })
    )
  })

  it('rejects a stop handler that does not run at a stop', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        stopHandlers: [{ handler: 'record-stop' }, { handler: 'warn-before-stop' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'stopHandlers', 1, 'handler'],
            value: 'warn-before-stop',
            allowedValues: [
              'let-running-action-finish',
              'drop-incomplete-action',
              'record-stop',
              'write-handover',
              'check-consistency',
              'keep-partial-result',
              'discard-result'
            ]
          }
        ]
      })
    )
  })

  it('rejects a stop handler that the scope of the rule does not have', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'stop',
        stopHandlers: [{ handler: 'write-handover' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'stopHandlers', 0, 'handler'],
            value: 'write-handover',
            allowedValues: [
              'let-running-action-finish',
              'record-stop',
              'check-consistency',
              'keep-partial-result',
              'discard-result'
            ]
          }
        ]
      })
    )
  })

  it('rejects a handler after the stop that the mode of the rule does not allow', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        afterStopHandlers: [{ handler: 'resume-current' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'afterStopHandlers', 0, 'handler'],
            value: 'resume-current',
            allowedValues: [
              'reconstruct-handover',
              'check-consistency',
              'roll-back-to-checkpoint',
              'compensate-actions',
              'start-next-from-handover',
              'retry',
              'escalate'
            ]
          }
        ]
      })
    )
  })

  it('rejects a handler after the stop that the scope of the rule does not have', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'step',
        limit: 'duration',
        value: 300_000,
        effect: 'interrupt-current',
        mode: 'stop',
        afterStopHandlers: [{ handler: 'start-next-from-handover' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'afterStopHandlers', 0, 'handler'],
            value: 'start-next-from-handover',
            allowedValues: [
              'check-consistency',
              'roll-back-to-checkpoint',
              'compensate-actions',
              'retry',
              'escalate'
            ]
          }
        ]
      })
    )
  })

  it('rejects a limit value that is less than one', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'duration', value: 0, effect: 'interrupt-current', mode: 'stop' }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'number-out-of-range',
            path: ['limitRules', 0, 'value'],
            value: 0,
            minimum: 1,
            maximum: Number.MAX_SAFE_INTEGER
          }
        ]
      })
    )
  })

  it('rejects a limit value that is not a whole number', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'duration', value: 1.5, effect: 'interrupt-current', mode: 'stop' }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [{ code: 'number-not-whole', path: ['limitRules', 0, 'value'], value: 1.5 }]
      })
    )
  })

  it('builds threshold handlers at one percent and at ninety-nine percent', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        thresholdHandlers: [
          { handler: 'warn-before-stop', thresholdPercent: 1 },
          { handler: 'warn-before-stop', thresholdPercent: 99 }
        ]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.thresholdHandlers).toMatchObject([
      { thresholdValue: 2_000 },
      { thresholdValue: 198_000 }
    ])
  })

  it('rejects a threshold percent outside one to ninety-nine', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        thresholdHandlers: [
          { handler: 'warn-before-stop', thresholdPercent: 0 },
          { handler: 'warn-before-stop', thresholdPercent: 100 }
        ]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'number-out-of-range',
            path: ['limitRules', 0, 'thresholdHandlers', 0, 'thresholdPercent'],
            value: 0,
            minimum: 1,
            maximum: 99
          },
          {
            code: 'number-out-of-range',
            path: ['limitRules', 0, 'thresholdHandlers', 1, 'thresholdPercent'],
            value: 100,
            minimum: 1,
            maximum: 99
          }
        ]
      })
    )
  })

  it('rejects a threshold percent that is not a whole number', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'step',
        limit: 'duration',
        value: 90_000,
        effect: 'interrupt-current',
        mode: 'stop',
        thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 66.6 }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'number-not-whole',
            path: ['limitRules', 0, 'thresholdHandlers', 0, 'thresholdPercent'],
            value: 66.6
          }
        ]
      })
    )
  })

  it('builds interval handlers at one unit and at one unit less than the limit', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'nested-scope-count',
        value: 40,
        effect: 'end-after-current',
        mode: 'stop',
        intervalHandlers: [
          { handler: 'update-checkpoint', interval: 1 },
          { handler: 'update-checkpoint', interval: 39 }
        ]
      }
    ])

    const preset = buildAgentPreset(definition)

    expect(preset.limitRules[0]?.intervalHandlers).toMatchObject([
      { interval: 1 },
      { interval: 39 }
    ])
  })

  it('rejects an interval outside one to one unit less than the limit', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'nested-scope-count',
        value: 40,
        effect: 'end-after-current',
        mode: 'stop',
        intervalHandlers: [
          { handler: 'update-checkpoint', interval: 0 },
          { handler: 'update-checkpoint', interval: 40 }
        ]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'number-out-of-range',
            path: ['limitRules', 0, 'intervalHandlers', 0, 'interval'],
            value: 0,
            minimum: 1,
            maximum: 39
          },
          {
            code: 'number-out-of-range',
            path: ['limitRules', 0, 'intervalHandlers', 1, 'interval'],
            value: 40,
            minimum: 1,
            maximum: 39
          }
        ]
      })
    )
  })

  it('reports the violations of the names and of the numbers of a limit rule in one error', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'cost', value: 0, effect: 'interrupt-current', mode: 'stop' }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          expect.objectContaining({ code: 'value-not-allowed', path: ['limitRules', 0, 'limit'] }),
          expect.objectContaining({ code: 'number-out-of-range', path: ['limitRules', 0, 'value'] })
        ]
      })
    )
  })

  it('rejects a handler without the parameter that it needs', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        stopHandlers: [{ handler: 'record-stop' }, { handler: 'let-running-action-finish' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-missing',
            path: ['limitRules', 0, 'stopHandlers', 1, 'gracePeriodMilliseconds']
          }
        ]
      })
    )
  })

  it('rejects a retry without its maximum retry count', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        afterStopHandlers: [{ handler: 'retry' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-missing',
            path: ['limitRules', 0, 'afterStopHandlers', 0, 'maximumRetryCount']
          }
        ]
      })
    )
  })

  it('rejects a parameter that the handler does not have', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'session',
        limit: 'token-count',
        value: 200_000,
        effect: 'end-after-current',
        mode: 'stop',
        afterStopHandlers: [{ handler: 'check-consistency', gracePeriodMilliseconds: 30_000 }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'afterStopHandlers', 0],
            value: 'gracePeriodMilliseconds',
            allowedValues: []
          }
        ]
      })
    )
  })

  it('rejects a parameter of a handler that is less than one', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'stop',
        stopHandlers: [{ handler: 'let-running-action-finish', gracePeriodMilliseconds: 0 }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'number-out-of-range',
            path: ['limitRules', 0, 'stopHandlers', 0, 'gracePeriodMilliseconds'],
            value: 0,
            minimum: 1,
            maximum: Number.MAX_SAFE_INTEGER
          }
        ]
      })
    )
  })

  it('reports every violation of every limit rule in the order of the definition', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'cost', value: 1_000, effect: 'end-after-current', mode: 'pause' },
      {
        scope: 'session',
        limit: 'input-token-count',
        value: 150_000,
        effect: 'interrupt-current',
        mode: 'stop'
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          expect.objectContaining({ path: ['limitRules', 0, 'limit'], value: 'cost' }),
          expect.objectContaining({
            path: ['limitRules', 0, 'effect'],
            value: 'end-after-current'
          }),
          expect.objectContaining({ path: ['limitRules', 0, 'mode'], value: 'pause' }),
          expect.objectContaining({ path: ['limitRules', 1, 'effect'], value: 'interrupt-current' })
        ]
      })
    )
  })

  it('rejects a specialization that the role does not have', () => {
    const definition: TAgentPresetDefinition = {
      name: 'system-architect',
      role: 'architect',
      specializations: ['backend', 'ui'],
      model: 'anthropic/claude-opus-5-5'
    }

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['specializations', 1],
            value: 'ui',
            allowedValues: AGENT_SPECIALIZATIONS_BY_ROLE.architect
          }
        ]
      })
    )
  })

  it('rejects every specialization of a role that has none', () => {
    const definition: TAgentPresetDefinition = {
      name: 'task-manager',
      role: 'manager',
      specializations: ['backend'],
      model: 'anthropic/claude-opus-5-5'
    }

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['specializations', 0],
            value: 'backend',
            allowedValues: []
          }
        ]
      })
    )
  })

  it('reports the violations of the specializations and of the limit rules in one error', () => {
    const definition: TAgentPresetDefinition = {
      name: 'task-manager',
      role: 'manager',
      specializations: ['backend'],
      model: 'anthropic/claude-opus-5-5',
      limitRules: [
        { scope: 'tool', limit: 'cost', value: 1_000, effect: 'interrupt-current', mode: 'stop' }
      ]
    }

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          expect.objectContaining({ path: ['specializations', 0], value: 'backend' }),
          expect.objectContaining({ path: ['limitRules', 0, 'limit'], value: 'cost' })
        ]
      })
    )
  })

  it('rejects a handler after a failure that does not run after a failure', () => {
    const definition = createDefinitionWithFailureRules([
      {
        scope: 'session',
        afterFailureHandlers: [{ handler: 'escalate' }, { handler: 'resume-current' }]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['failureRules', 0, 'afterFailureHandlers', 1, 'handler'],
            value: 'resume-current',
            allowedValues: [
              'reconstruct-handover',
              'check-consistency',
              'roll-back-to-checkpoint',
              'compensate-actions',
              'start-next-from-handover',
              'retry',
              'escalate'
            ]
          }
        ]
      })
    )
  })

  it('rejects a handler after a failure that the scope of the rule does not have', () => {
    const definition = createDefinitionWithFailureRules([
      { scope: 'tool', afterFailureHandlers: [{ handler: 'reconstruct-handover' }] }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['failureRules', 0, 'afterFailureHandlers', 0, 'handler'],
            value: 'reconstruct-handover',
            allowedValues: [
              'check-consistency',
              'roll-back-to-checkpoint',
              'compensate-actions',
              'retry',
              'escalate'
            ]
          }
        ]
      })
    )
  })

  it('rejects a retry after a failure without its maximum retry count', () => {
    const definition = createDefinitionWithFailureRules([
      { scope: 'tool', afterFailureHandlers: [{ handler: 'retry' }] }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-missing',
            path: ['failureRules', 0, 'afterFailureHandlers', 0, 'maximumRetryCount']
          }
        ]
      })
    )
  })

  it('rejects a second retry after the stop', () => {
    const definition = createDefinitionWithLimitRules([
      {
        scope: 'tool',
        limit: 'duration',
        value: 120_000,
        effect: 'interrupt-current',
        mode: 'stop',
        afterStopHandlers: [
          { handler: 'retry', maximumRetryCount: 3 },
          { handler: 'escalate' },
          { handler: 'retry', maximumRetryCount: 1 }
        ]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['limitRules', 0, 'afterStopHandlers', 2, 'handler'],
            value: 'retry',
            allowedValues: [
              'check-consistency',
              'roll-back-to-checkpoint',
              'compensate-actions',
              'escalate'
            ]
          }
        ]
      })
    )
  })

  it('rejects a second retry after a failure', () => {
    const definition = createDefinitionWithFailureRules([
      {
        scope: 'tool',
        afterFailureHandlers: [
          { handler: 'retry', maximumRetryCount: 3 },
          { handler: 'retry', maximumRetryCount: 1 }
        ]
      }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['failureRules', 0, 'afterFailureHandlers', 1, 'handler'],
            value: 'retry',
            allowedValues: [
              'check-consistency',
              'roll-back-to-checkpoint',
              'compensate-actions',
              'escalate'
            ]
          }
        ]
      })
    )
  })

  it('rejects a second failure rule on the same scope', () => {
    const definition = createDefinitionWithFailureRules([
      { scope: 'tool', afterFailureHandlers: [{ handler: 'escalate' }] },
      { scope: 'tool', afterFailureHandlers: [{ handler: 'check-consistency' }] }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          {
            code: 'value-not-allowed',
            path: ['failureRules', 1, 'scope'],
            value: 'tool',
            allowedValues: ['session', 'step']
          }
        ]
      })
    )
  })

  it('reports the violations of the limit rules and of the failure rules in one error', () => {
    const definition: TAgentPresetDefinition = {
      name: 'backend-developer',
      role: 'developer',
      specializations: ['backend'],
      model: 'anthropic/claude-sonnet-5-5',
      limitRules: [
        { scope: 'tool', limit: 'cost', value: 1_000, effect: 'interrupt-current', mode: 'stop' }
      ],
      failureRules: [{ scope: 'step', afterFailureHandlers: [{ handler: 'resume-current' }] }]
    }

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        violations: [
          expect.objectContaining({ path: ['limitRules', 0, 'limit'], value: 'cost' }),
          expect.objectContaining({
            path: ['failureRules', 0, 'afterFailureHandlers', 0, 'handler'],
            value: 'resume-current'
          })
        ]
      })
    )
  })

  it('throws the definition error of the package', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'cost', value: 1_000, effect: 'interrupt-current', mode: 'stop' }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(AgentPresetDefinitionError)
  })

  it('names the preset and the kind of the failure in the error', () => {
    const definition = createDefinitionWithLimitRules([
      { scope: 'tool', limit: 'cost', value: 1_000, effect: 'interrupt-current', mode: 'stop' }
    ])

    expect(() => buildAgentPreset(definition)).toThrow(
      expect.objectContaining({
        code: 'invalid-agent-preset-definition',
        presetName: 'backend-developer'
      })
    )
  })
})

import { describe, expect, it } from 'vitest'

import { AGENT_DOCUMENT_KINDS_BY_ROLE } from '../../agent-document/relations/agent-document-kind-by-role.js'
import { AGENT_LIMIT_UNIT_BY_LIMIT } from '../../agent-limit/relations/agent-limit-unit-by-limit.js'
import { AGENT_ROLE_DESCRIPTIONS } from '../../agent-role/dictionaries/agent-role-description.js'
import { AGENT_SPECIALIZATION_DESCRIPTIONS } from '../../agent-specialization/dictionaries/agent-specialization-description.js'

import { buildAgentPreset } from './build-agent-preset.js'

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
            { handler: 'let-running-action-finish' }
          ]
        }
      ]
    })

    expect(preset.limitRules[0]?.stopHandlers).toEqual([
      { handler: 'record-stop', phase: 'closing' },
      { handler: 'write-handover', phase: 'completion' },
      { handler: 'let-running-action-finish', phase: 'execution' }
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
      { handler: 'start-next-from-handover' },
      { handler: 'check-consistency' }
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

    expect(preset.limitRules).toMatchObject([{ stopHandlers: [], afterStopHandlers: [] }])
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
})

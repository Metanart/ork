import { describe, expect, it } from 'vitest'

import { AGENT_DOCUMENT_KINDS_BY_ROLE } from '../../agent-document/relations/agent-document-kind-by-role.js'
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

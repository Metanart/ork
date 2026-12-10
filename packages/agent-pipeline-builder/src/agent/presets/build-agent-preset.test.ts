import { describe, expect, it } from 'vitest'

import { DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS } from '../../document/kinds/document-kind-unfinished-instructions.js'
import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('builds the whole preset of a role from its defaults', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    expect(agentPreset).toStrictEqual({
      role: 'reviewer',
      specialization: null,
      tools: ['finish-document', 'submit-verdict'],
      writtenDocumentKinds: ['findings', 'handover'],
      session: {
        limits: {
          duration: null,
          'token-count': null,
          cost: null,
          'agent-step-count': { maximum: 100, unit: 'count' },
          'tool-call-count': null,
          'repeated-agent-step-count': { maximum: 3, unit: 'count' },
          'subagent-depth': null
        }
      },
      instructions: `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.reviewer}\n\n${DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.findings}`
    })
  })

  it('builds a preset without a specialization that stays the same after JSON serialization', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    const restoredAgentPreset: unknown = JSON.parse(JSON.stringify(agentPreset))

    expect(restoredAgentPreset).toStrictEqual(agentPreset)
  })

  it('puts the default specialization instructions after the role instructions, separated by an empty line', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      specialization: 'backend',
      writtenDocumentKinds: []
    })

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend}`
    )
  })

  it('keeps the specialization of the definition in the preset', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', specialization: 'backend' })

    expect(agentPreset.specialization).toBe('backend')
  })

  it('uses the custom instructions of the role instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', writtenDocumentKinds: [] },
      { roleInstructions: { developer: 'Custom developer instructions.' } }
    )

    expect(agentPreset.instructions).toBe('Custom developer instructions.')
  })

  it('keeps the default instructions of a role that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect', writtenDocumentKinds: [] },
      { roleInstructions: { developer: 'Custom developer instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.architect)
  })

  it('uses the custom instructions of the specialization instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', specialization: 'frontend', writtenDocumentKinds: [] },
      { specializationInstructions: { frontend: 'Custom frontend instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom frontend instructions.`
    )
  })

  it('keeps the default instructions of a specialization that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', specialization: 'database', writtenDocumentKinds: [] },
      { specializationInstructions: { frontend: 'Custom frontend instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.database}`
    )
  })

  it.each([
    { role: 'developer', expectedTools: ['finish-document'] },
    { role: 'architect', expectedTools: ['finish-document'] },
    { role: 'manager', expectedTools: ['finish-document'] },
    { role: 'reviewer', expectedTools: ['finish-document', 'submit-verdict'] }
  ] as const)('gives the $role its default tools', ({ role, expectedTools }) => {
    const agentPreset = buildAgentPreset({ role })

    expect(agentPreset.tools).toStrictEqual(expectedTools)
  })

  it('uses the tools of the definition instead of the default tools of the role', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer', tools: ['submit-verdict'] })

    expect(agentPreset.tools).toStrictEqual(['submit-verdict'])
  })

  it('builds a preset without tools when the definition gives an empty list of tools', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', tools: [] })

    expect(agentPreset.tools).toStrictEqual([])
  })

  it.each([
    { role: 'developer', expectedWrittenDocumentKinds: ['report', 'handover'] },
    { role: 'reviewer', expectedWrittenDocumentKinds: ['findings', 'handover'] },
    { role: 'architect', expectedWrittenDocumentKinds: ['design', 'findings'] },
    { role: 'manager', expectedWrittenDocumentKinds: ['task', 'plan', 'design'] }
  ] as const)(
    'gives the $role the document kinds it writes by default',
    ({ role, expectedWrittenDocumentKinds }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(agentPreset.writtenDocumentKinds).toStrictEqual(expectedWrittenDocumentKinds)
    }
  )

  it('uses the written document kinds of the definition instead of the default ones of the role', () => {
    const agentPreset = buildAgentPreset({
      role: 'architect',
      writtenDocumentKinds: ['analysis', 'handover']
    })

    expect(agentPreset.writtenDocumentKinds).toStrictEqual(['analysis', 'handover'])
  })

  it('builds a preset that writes no documents when the definition gives an empty list of document kinds', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', writtenDocumentKinds: [] })

    expect(agentPreset.writtenDocumentKinds).toStrictEqual([])
  })

  it('puts the unfinished instructions of the written document kinds after the specialization instructions, in the order of the list', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      specialization: 'backend',
      writtenDocumentKinds: ['report', 'plan']
    })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer,
        DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.report,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.plan
      ].join('\n\n')
    )
  })

  it('puts the unfinished instructions of the default document kinds of the role after the role instructions', () => {
    const agentPreset = buildAgentPreset({ role: 'architect' })

    expect(agentPreset.instructions).toBe(
      [
        DEFAULT_AGENT_ROLE_INSTRUCTIONS.architect,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.design,
        DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.findings
      ].join('\n\n')
    )
  })

  it('adds nothing for a written document kind that has no unfinished instructions', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', writtenDocumentKinds: ['handover'] })

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('uses the custom unfinished instructions of a document kind instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', writtenDocumentKinds: ['report'] },
      { documentKindUnfinishedInstructions: { report: 'Custom report instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom report instructions.`
    )
  })

  it('keeps the default unfinished instructions of a document kind that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', writtenDocumentKinds: ['report'] },
      { documentKindUnfinishedInstructions: { plan: 'Custom plan instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_DOCUMENT_KIND_UNFINISHED_INSTRUCTIONS.report}`
    )
  })

  it('adds the custom unfinished instructions of a document kind that has no default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', writtenDocumentKinds: ['handover'] },
      { documentKindUnfinishedInstructions: { handover: 'Custom handover instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom handover instructions.`
    )
  })

  it('adds nothing for a document kind whose unfinished instructions are switched off with null', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', writtenDocumentKinds: ['report'] },
      { documentKindUnfinishedInstructions: { report: null } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer)
  })

  it('gives every limit of the session the maximum of the definition with the unit of the limit', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: {
        limits: {
          duration: 1_800_000,
          'token-count': 2_000_000,
          cost: 5_000_000,
          'agent-step-count': 60,
          'tool-call-count': 200,
          'repeated-agent-step-count': 5,
          'subagent-depth': 2
        }
      }
    })

    expect(agentPreset.session.limits).toStrictEqual({
      duration: { maximum: 1_800_000, unit: 'millisecond' },
      'token-count': { maximum: 2_000_000, unit: 'token' },
      cost: { maximum: 5_000_000, unit: 'microdollar' },
      'agent-step-count': { maximum: 60, unit: 'count' },
      'tool-call-count': { maximum: 200, unit: 'count' },
      'repeated-agent-step-count': { maximum: 5, unit: 'count' },
      'subagent-depth': { maximum: 2, unit: 'count' }
    })
  })

  it('keeps the default maximum of a session limit that the definition does not set', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'agent-step-count': 60 } }
    })

    expect(agentPreset.session.limits['repeated-agent-step-count']).toStrictEqual({
      maximum: 3,
      unit: 'count'
    })
  })

  it('keeps a session limit without a default maximum switched off when the definition does not set it', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'agent-step-count': 60 } }
    })

    expect(agentPreset.session.limits.duration).toBeNull()
  })

  it('switches off a default session limit that the definition sets to null', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      session: { limits: { 'repeated-agent-step-count': null } }
    })

    expect(agentPreset.session.limits['repeated-agent-step-count']).toBeNull()
  })
})

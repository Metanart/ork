import { describe, expect, it } from 'vitest'

import { DEFAULT_AGENT_ROLE_INSTRUCTIONS } from '../roles/agent-role-instructions.js'
import { DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS } from '../specializations/agent-specialization-instructions.js'

import { buildAgentPreset } from './build-agent-preset.js'

describe('buildAgentPreset', () => {
  it('builds a preset of a role without a specialization from the default role instructions', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    expect(agentPreset).toStrictEqual({
      role: 'reviewer',
      specialization: null,
      tools: ['finish-document', 'submit-verdict'],
      writtenDocumentKinds: ['findings', 'handover'],
      instructions: DEFAULT_AGENT_ROLE_INSTRUCTIONS.reviewer
    })
  })

  it('builds a preset without a specialization that stays the same after JSON serialization', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer' })

    const restoredAgentPreset: unknown = JSON.parse(JSON.stringify(agentPreset))

    expect(restoredAgentPreset).toStrictEqual(agentPreset)
  })

  it('puts the default specialization instructions after the role instructions, separated by an empty line', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', specialization: 'backend' })

    expect(agentPreset).toEqual({
      role: 'developer',
      specialization: 'backend',
      tools: ['finish-document'],
      writtenDocumentKinds: ['report', 'handover'],
      instructions: `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\n${DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS.backend}`
    })
  })

  it('uses the custom instructions of the role instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { roleInstructions: { developer: 'Custom developer instructions.' } }
    )

    expect(agentPreset.instructions).toBe('Custom developer instructions.')
  })

  it('keeps the default instructions of a role that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'architect' },
      { roleInstructions: { developer: 'Custom developer instructions.' } }
    )

    expect(agentPreset.instructions).toBe(DEFAULT_AGENT_ROLE_INSTRUCTIONS.architect)
  })

  it('uses the custom instructions of the specialization instead of the default ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', specialization: 'frontend' },
      { specializationInstructions: { frontend: 'Custom frontend instructions.' } }
    )

    expect(agentPreset.instructions).toBe(
      `${DEFAULT_AGENT_ROLE_INSTRUCTIONS.developer}\n\nCustom frontend instructions.`
    )
  })

  it('keeps the default instructions of a specialization that has no custom ones', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer', specialization: 'database' },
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
})

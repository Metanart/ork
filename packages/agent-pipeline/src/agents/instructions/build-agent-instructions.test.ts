import { describe, expect, it } from 'vitest'

import type { TAgentPreset } from '../types/agent-preset.types.js'
import { AGENT_ROLES } from '../../../../agent-pipeline-builder/src/agent-role/agent-role.js'
import { AGENT_SPECIALIZATIONS } from '../../../../agent-pipeline-builder/src/agent-specialization/agent-specialization.js'

import { buildAgentInstructions } from './build-agent-instructions.js'

const PRESET: TAgentPreset = {
  id: 'developer-agent',
  name: 'Developer',
  description: 'Writes code.',
  profile: { role: 'developer' },
  modelPath: 'anthropic/claude-opus-5-5',
  workAccess: 'read-write',
  scopes: {}
}

describe('buildAgentInstructions', () => {
  it('starts with the role of the agent and its description', () => {
    const instructions = buildAgentInstructions(PRESET)

    expect(instructions).toBe(`Role: developer. ${AGENT_ROLES.developer}`)
  })

  it('names the specialization of the agent and its description after the role', () => {
    const instructions = buildAgentInstructions({
      ...PRESET,
      profile: { role: 'developer', specialization: 'database' }
    })

    expect(instructions).toBe(
      `Role: developer. ${AGENT_ROLES.developer}\nSpecialization: database. ${AGENT_SPECIALIZATIONS.database}`
    )
  })

  it('puts the instructions of the preset after the profile', () => {
    const instructions = buildAgentInstructions({ ...PRESET, instructions: 'Write tests first.' })

    expect(instructions).toBe(`Role: developer. ${AGENT_ROLES.developer}\n\nWrite tests first.`)
  })
})

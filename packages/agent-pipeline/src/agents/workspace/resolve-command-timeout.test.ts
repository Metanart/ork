import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '@metanart/agent-pipeline-builder'

import { resolveCommandTimeout } from './resolve-command-timeout.js'

describe('resolveCommandTimeout', () => {
  it('takes the duration limit of a tool call from the preset', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limits: { duration: 45000 } }
    })

    expect(resolveCommandTimeout(agentPreset)).toBe(45000)
  })

  it('sets no timeout for a preset without a duration limit of a tool call', () => {
    const agentPreset = buildAgentPreset({
      role: 'developer',
      toolCall: { limits: { duration: null } }
    })

    expect(resolveCommandTimeout(agentPreset)).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'

import { defineAgentPipelineBuilderConfig } from './define-agent-pipeline-builder-config.js'

describe('defineAgentPipelineBuilderConfig', () => {
  it('returns the config that it receives', () => {
    const config = { agentPresets: { reviewer: { role: 'reviewer' } } } as const

    expect(defineAgentPipelineBuilderConfig(config)).toBe(config)
  })
})

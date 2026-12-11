import { describe, expect, it } from 'vitest'

import { createScriptedRoundAgent } from '@/test-fixtures'

import { selectRoundAgents } from './select-round-agents.js'

const DEVELOPER = createScriptedRoundAgent('developer', []).roundAgent
const REVIEWER = createScriptedRoundAgent('reviewer', []).roundAgent

describe('selectRoundAgents', () => {
  it('pairs the agent of each role of the round with its preset', () => {
    const roundAgents = selectRoundAgents({
      agentByName: { reviewer: REVIEWER.agent, developer: DEVELOPER.agent },
      agentPresetByName: { reviewer: REVIEWER.agentPreset, developer: DEVELOPER.agentPreset }
    })

    expect(roundAgents).toEqual({ developer: DEVELOPER, reviewer: REVIEWER })
  })

  it('refuses presets that have no reviewer', () => {
    expect(() =>
      selectRoundAgents({
        agentByName: { reviewer: REVIEWER.agent, developer: DEVELOPER.agent },
        agentPresetByName: { developer: DEVELOPER.agentPreset }
      })
    ).toThrow(
      expect.objectContaining({
        code: 'ROUND_AGENT_MISSING',
        details: { agentPresetName: 'reviewer' }
      })
    )
  })

  it('refuses agents that have no developer', () => {
    expect(() =>
      selectRoundAgents({
        agentByName: { reviewer: REVIEWER.agent },
        agentPresetByName: { reviewer: REVIEWER.agentPreset, developer: DEVELOPER.agentPreset }
      })
    ).toThrow(
      expect.objectContaining({
        code: 'ROUND_AGENT_MISSING',
        details: { agentPresetName: 'developer' }
      })
    )
  })
})

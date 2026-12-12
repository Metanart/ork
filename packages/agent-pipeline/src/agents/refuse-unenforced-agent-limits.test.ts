import { describe, expect, it } from 'vitest'

import { buildAgentPreset, type TAgentPresetDefinition } from '@metanart/agent-pipeline-builder'

import { AgentAdapterError } from './agent-adapter-error.js'
import { refuseUnenforcedAgentLimits } from './refuse-unenforced-agent-limits.js'

type TAgentLimitDefinition = Pick<TAgentPresetDefinition, 'session' | 'toolCall'>

type TRefusedAgentLimit = {
  readonly limit: string
  readonly stopEffect: string
  readonly definition: TAgentLimitDefinition
}

const UNENFORCED_SESSION_LIMITS = [
  {
    limit: 'duration',
    stopEffect: 'end-after-agent-step',
    definition: { session: { limits: { duration: 3_600_000 } } }
  },
  {
    limit: 'duration',
    stopEffect: 'interrupt',
    definition: {
      session: { limits: { duration: 3_600_000 }, limitStopEffects: { duration: 'interrupt' } }
    }
  },
  {
    limit: 'token-count',
    stopEffect: 'end-after-agent-step',
    definition: { session: { limits: { 'token-count': 2_000_000 } } }
  },
  {
    limit: 'cost',
    stopEffect: 'end-after-agent-step',
    definition: { session: { limits: { cost: 5_000_000 } } }
  },
  {
    limit: 'tool-call-count',
    stopEffect: 'end-after-agent-step',
    definition: { session: { limits: { 'tool-call-count': 200 } } }
  },
  {
    limit: 'subagent-depth',
    stopEffect: 'end-after-agent-step',
    definition: { session: { limits: { 'subagent-depth': 2 } } }
  },
  {
    limit: 'agent-step-count',
    stopEffect: 'interrupt',
    definition: { session: { limitStopEffects: { 'agent-step-count': 'interrupt' } } }
  },
  {
    limit: 'repeated-agent-step-count',
    stopEffect: 'interrupt',
    definition: { session: { limitStopEffects: { 'repeated-agent-step-count': 'interrupt' } } }
  }
] as const satisfies readonly TRefusedAgentLimit[]

const UNENFORCED_TOOL_CALL_LIMITS = [
  {
    limit: 'token-count',
    stopEffect: 'interrupt',
    definition: { toolCall: { limits: { 'token-count': 50_000 } } }
  },
  {
    limit: 'cost',
    stopEffect: 'interrupt',
    definition: { toolCall: { limits: { cost: 500_000 } } }
  },
  {
    limit: 'duration',
    stopEffect: 'truncate-tool-result',
    definition: { toolCall: { limitStopEffects: { duration: 'truncate-tool-result' } } }
  },
  {
    limit: 'tool-result-token-count',
    stopEffect: 'interrupt',
    definition: { toolCall: { limitStopEffects: { 'tool-result-token-count': 'interrupt' } } }
  }
] as const satisfies readonly TRefusedAgentLimit[]

function refuseDeveloperLimits(definition: TAgentLimitDefinition): void {
  refuseUnenforcedAgentLimits({
    agentPresetName: 'developer',
    agentPreset: buildAgentPreset({ role: 'developer', ...definition })
  })
}

describe('refuseUnenforcedAgentLimits', () => {
  it('accepts an agent preset with the default limits', () => {
    expect(() => refuseDeveloperLimits({})).not.toThrow()
  })

  it('refuses a limit that the agents module does not enforce with an error of the agents module', () => {
    expect(() =>
      refuseDeveloperLimits({ session: { limits: { duration: 3_600_000 } } })
    ).toThrowError(AgentAdapterError)
  })

  it.each(UNENFORCED_SESSION_LIMITS)(
    'refuses the $limit of a session with the stop effect $stopEffect',
    ({ limit, stopEffect, definition }) => {
      expect(() => refuseDeveloperLimits(definition)).toThrowError(
        expect.objectContaining({
          code: 'AGENT_LIMIT_NOT_ENFORCED',
          details: { agentPresetName: 'developer', scope: 'agent-session', limit, stopEffect }
        })
      )
    }
  )

  it.each(UNENFORCED_TOOL_CALL_LIMITS)(
    'refuses the $limit of a tool call with the stop effect $stopEffect',
    ({ limit, stopEffect, definition }) => {
      expect(() => refuseDeveloperLimits(definition)).toThrowError(
        expect.objectContaining({
          code: 'AGENT_LIMIT_NOT_ENFORCED',
          details: { agentPresetName: 'developer', scope: 'agent-tool-call', limit, stopEffect }
        })
      )
    }
  )
})

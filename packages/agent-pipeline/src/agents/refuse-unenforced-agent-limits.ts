import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

import type {
  TAgentAdapterErrorDetails,
  TAgentLimitScopeSettings,
  TEnforcedAgentLimit,
  TRefuseUnenforcedAgentLimitsOptions
} from './agent-adapter.types.js'
import { AgentAdapterError } from './agent-adapter-error.js'

const ENFORCED_AGENT_LIMITS = [
  { scope: 'agent-session', limit: 'agent-step-count', stopEffect: 'end-after-agent-step' },
  {
    scope: 'agent-session',
    limit: 'repeated-agent-step-count',
    stopEffect: 'end-after-agent-step'
  },
  { scope: 'agent-session', limit: 'duration', stopEffect: 'end-after-agent-step' },
  { scope: 'agent-session', limit: 'token-count', stopEffect: 'end-after-agent-step' },
  { scope: 'agent-session', limit: 'tool-call-count', stopEffect: 'end-after-agent-step' },
  { scope: 'agent-tool-call', limit: 'duration', stopEffect: 'interrupt' },
  {
    scope: 'agent-tool-call',
    limit: 'tool-result-token-count',
    stopEffect: 'truncate-tool-result'
  }
] as const satisfies readonly TEnforcedAgentLimit[]

function listAgentLimitScopes({ session, toolCall }: TAgentPreset): TAgentLimitScopeSettings[] {
  return [
    { scope: 'agent-session', limitSettings: session.limits },
    { scope: 'agent-tool-call', limitSettings: toolCall.limits }
  ]
}

function isEnforcedAgentLimit(
  scope: TAgentLimitScopeSettings['scope'],
  limit: string,
  stopEffect: string
): boolean {
  return ENFORCED_AGENT_LIMITS.some(
    (enforcedLimit) =>
      enforcedLimit.scope === scope &&
      enforcedLimit.limit === limit &&
      enforcedLimit.stopEffect === stopEffect
  )
}

function findUnenforcedAgentLimit(
  agentPreset: TAgentPreset
): TAgentAdapterErrorDetails | undefined {
  for (const { scope, limitSettings } of listAgentLimitScopes(agentPreset)) {
    for (const [limit, limitSetting] of Object.entries(limitSettings)) {
      if (limitSetting !== null && !isEnforcedAgentLimit(scope, limit, limitSetting.stopEffect)) {
        return { scope, limit, stopEffect: limitSetting.stopEffect }
      }
    }
  }
  return undefined
}

export function refuseUnenforcedAgentLimits({
  agentPresetName,
  agentPreset
}: TRefuseUnenforcedAgentLimitsOptions): void {
  const unenforcedLimit = findUnenforcedAgentLimit(agentPreset)
  if (unenforcedLimit === undefined) {
    return
  }
  throw new AgentAdapterError(
    'AGENT_LIMIT_NOT_ENFORCED',
    `The agent preset "${agentPresetName}" switches on a limit with a stop effect that the agents module does not enforce: ${JSON.stringify(unenforcedLimit)}`,
    { agentPresetName, ...unenforcedLimit }
  )
}

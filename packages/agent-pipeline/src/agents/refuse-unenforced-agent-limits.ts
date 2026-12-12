import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

import type {
  TAgentAdapterErrorDetails,
  TEnforcedAgentSessionLimit,
  TRefuseUnenforcedAgentLimitsOptions
} from './agent-adapter.types.js'
import { AgentAdapterError } from './agent-adapter-error.js'

const ENFORCED_AGENT_SESSION_LIMITS = [
  { limit: 'agent-step-count', stopEffect: 'end-after-agent-step' },
  { limit: 'repeated-agent-step-count', stopEffect: 'end-after-agent-step' }
] as const satisfies readonly TEnforcedAgentSessionLimit[]

function isEnforcedAgentSessionLimit(limit: string, stopEffect: string): boolean {
  return ENFORCED_AGENT_SESSION_LIMITS.some(
    (enforcedLimit) => enforcedLimit.limit === limit && enforcedLimit.stopEffect === stopEffect
  )
}

function findUnenforcedAgentSessionLimit({
  session
}: TAgentPreset): TAgentAdapterErrorDetails | undefined {
  for (const [limit, limitSetting] of Object.entries(session.limits)) {
    if (limitSetting !== null && !isEnforcedAgentSessionLimit(limit, limitSetting.stopEffect)) {
      return { scope: 'agent-session', limit, stopEffect: limitSetting.stopEffect }
    }
  }
  return undefined
}

export function refuseUnenforcedAgentLimits({
  agentPresetName,
  agentPreset
}: TRefuseUnenforcedAgentLimitsOptions): void {
  const unenforcedLimit = findUnenforcedAgentSessionLimit(agentPreset)
  if (unenforcedLimit === undefined) {
    return
  }
  throw new AgentAdapterError(
    'AGENT_LIMIT_NOT_ENFORCED',
    `The agent preset "${agentPresetName}" switches on a limit with a stop effect that the agents module does not enforce: ${JSON.stringify(unenforcedLimit)}`,
    { agentPresetName, ...unenforcedLimit }
  )
}

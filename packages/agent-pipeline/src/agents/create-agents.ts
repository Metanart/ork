import type { Agent } from '@mastra/core/agent'

import { AGENT_SPECIALTIES, type TAgentSpecialty } from '@/shared'

import { buildDeveloperAgent } from './roles/developer-role.js'
import { buildReviewerAgent } from './roles/reviewer-role.js'
import type {
  TAgentDefinitionMatrix,
  TAgentRole,
  TAgents,
  TRoleAgentOptions
} from './agent-definition.types.js'

function createRoleAgents<GRole extends TAgentRole>(
  role: GRole,
  buildAgent: (options: TRoleAgentOptions<GRole>) => Agent,
  definitions: TAgentDefinitionMatrix[GRole]
): Readonly<Record<TAgentSpecialty, Agent>> {
  const agentEntries = AGENT_SPECIALTIES.map((specialty) => {
    const agent = buildAgent({ ...definitions[specialty], id: `${specialty}-${role}-agent` })
    return [specialty, agent] as const
  })
  return Object.fromEntries(agentEntries) as Record<TAgentSpecialty, Agent>
}

export function createAgents(definitions: TAgentDefinitionMatrix): TAgents {
  const byRole = {
    developer: createRoleAgents('developer', buildDeveloperAgent, definitions.developer),
    reviewer: createRoleAgents('reviewer', buildReviewerAgent, definitions.reviewer)
  }
  const agentEntries = Object.values(byRole)
    .flatMap((agentsBySpecialty) => Object.values(agentsBySpecialty))
    .map((agent) => [agent.id, agent] as const)
  return { byRole, byId: Object.fromEntries(agentEntries) }
}

import type { TAgentRole } from '../base/agent-role.types.js'
import type { TAgentSpecialization } from '../base/agent-specialization.types.js'

export const AGENT_SPECIALIZATIONS_BY_ROLE = {
  developer: ['ui', 'frontend', 'backend', 'database', 'infrastructure'],
  reviewer: ['ui', 'frontend', 'backend', 'database', 'infrastructure'],
  architect: ['frontend', 'backend', 'database', 'infrastructure'],
  manager: []
} as const satisfies Readonly<Record<TAgentRole, readonly TAgentSpecialization[]>>

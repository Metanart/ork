import type { TAgentRole } from '../../agent-role/types/agent-role.types.js'
import type { TAgentSpecialization } from '../types/agent-specialization.types.js'

export const AGENT_SPECIALIZATIONS_BY_ROLE = {
  developer: ['ui', 'frontend', 'backend', 'database', 'infrastructure'],
  reviewer: ['ui', 'frontend', 'backend', 'database', 'infrastructure'],
  architect: ['frontend', 'backend', 'database', 'infrastructure'],
  manager: []
} as const satisfies Readonly<Record<TAgentRole, readonly TAgentSpecialization[]>>

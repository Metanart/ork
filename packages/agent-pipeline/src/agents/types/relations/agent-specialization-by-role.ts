import type { TAgentRole } from '../../../../../agent-pipeline-builder/src/agent-role/agent-role.types.js'
import type { TAgentSpecialization } from '../../../../../agent-pipeline-builder/src/agent-specialization/agent-specialization.types.js'

export const AGENT_SPECIALIZATIONS_BY_ROLE = {
  developer: ['ui', 'frontend', 'backend', 'database', 'infrastructure'],
  reviewer: ['ui', 'frontend', 'backend', 'database', 'infrastructure'],
  architect: ['frontend', 'backend', 'database', 'infrastructure'],
  manager: []
} as const satisfies Readonly<Record<TAgentRole, readonly TAgentSpecialization[]>>

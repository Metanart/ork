import type { TAgentRole } from './agent-roles.types.js'

export const AGENT_ROLES = [
  'developer',
  'reviewer',
  'architect',
  'manager'
] as const satisfies readonly TAgentRole[]

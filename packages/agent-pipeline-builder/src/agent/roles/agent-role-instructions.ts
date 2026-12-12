import type { TAgentRoleInstructions } from './agent-roles.types.js'

export const DEFAULT_AGENT_ROLE_INSTRUCTIONS = {
  developer: 'Writes and changes code and its tests.',
  reviewer: 'Reviews changes and reports problems. Does not change code.',
  architect: 'Designs the structure of the system and records the decisions.',
  manager: 'Splits the work into tasks, assigns them and tracks their progress.'
} as const satisfies TAgentRoleInstructions

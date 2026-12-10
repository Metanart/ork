import type { TAgentRoleDescriptions } from '../types/agent-role-description.types.js'

export const AGENT_ROLE_DESCRIPTIONS = {
  developer: 'Writes and changes code and its tests.',
  reviewer: 'Reviews changes and reports problems. Does not change code.',
  architect: 'Designs the structure of the system and records the decisions.',
  manager: 'Splits the work into tasks, assigns them and tracks their progress.'
} as const satisfies TAgentRoleDescriptions

import type { TAgentToolsByRole } from './agent-tools.types.js'

export const DEFAULT_AGENT_TOOLS_BY_ROLE = {
  developer: ['finish-document'],
  reviewer: ['finish-document', 'submit-verdict'],
  architect: ['finish-document'],
  manager: ['finish-document']
} as const satisfies TAgentToolsByRole

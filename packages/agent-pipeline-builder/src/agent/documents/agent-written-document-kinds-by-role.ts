import type { TAgentWrittenDocumentKindsByRole } from './agent-written-document-kinds.types.js'

export const DEFAULT_AGENT_WRITTEN_DOCUMENT_KINDS_BY_ROLE = {
  developer: ['report', 'handover'],
  reviewer: ['findings', 'handover'],
  architect: ['design', 'findings'],
  manager: ['task', 'plan', 'design']
} as const satisfies TAgentWrittenDocumentKindsByRole

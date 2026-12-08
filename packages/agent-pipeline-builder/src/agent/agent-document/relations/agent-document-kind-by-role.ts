import type { TAgentRole } from '../../agent-role/types/agent-role.types.js'
import type { TAgentDocumentKind } from '../types/agent-document-kind.types.js'

export const AGENT_DOCUMENT_KINDS_BY_ROLE = {
  developer: {
    reads: ['task', 'plan', 'design', 'analysis', 'diagnosis', 'findings', 'handover', 'reference'],
    writes: ['report', 'handover', 'diagnosis', 'analysis']
  },
  reviewer: {
    reads: ['task', 'report', 'design', 'reference'],
    writes: ['findings']
  },
  architect: {
    reads: ['task', 'analysis', 'diagnosis', 'findings', 'handover', 'reference'],
    writes: ['analysis', 'design', 'handover']
  },
  manager: {
    reads: ['task', 'plan', 'report', 'findings', 'diagnosis', 'handover', 'reference'],
    writes: ['plan', 'task']
  }
} as const satisfies Readonly<
  Record<
    TAgentRole,
    {
      readonly reads: readonly TAgentDocumentKind[]
      readonly writes: readonly TAgentDocumentKind[]
    }
  >
>

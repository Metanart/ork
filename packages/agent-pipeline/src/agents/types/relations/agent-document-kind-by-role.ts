import type { TAgentDocumentKind } from '../../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'
import type { TAgentRole } from '../../../../../agent-pipeline-builder/src/agent-role/agent-role.types.js'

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

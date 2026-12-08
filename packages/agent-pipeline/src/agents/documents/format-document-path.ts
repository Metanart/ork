import type { TAgentDocumentKind } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'

export function formatDocumentPath(kind: TAgentDocumentKind): string {
  return `/session/${kind}.md`
}

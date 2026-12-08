import type { TAgentDocumentKind } from '../types/base/agent-document-kind.types.js'

export function formatDocumentPath(kind: TAgentDocumentKind): string {
  return `/session/${kind}.md`
}

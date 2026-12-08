import type { TAgentPreset } from '../types/agent-preset.types.js'
import type { TAgentDocumentKind } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'
import { AGENT_DOCUMENT_KINDS_BY_ROLE } from '../types/relations/agent-document-kind-by-role.js'

export function listWrittenDocumentKinds({ profile }: TAgentPreset): readonly TAgentDocumentKind[] {
  return profile.documents?.writes ?? AGENT_DOCUMENT_KINDS_BY_ROLE[profile.role].writes
}

import type { TAgentRole } from '../../../../../agent-pipeline-builder/src/agent-role/agent-role.types.js'

import type { AGENT_DOCUMENT_KINDS_BY_ROLE } from './agent-document-kind-by-role.js'

export type TAgentDocumentKindByRole = {
  readonly [GRole in TAgentRole]: {
    readonly reads: (typeof AGENT_DOCUMENT_KINDS_BY_ROLE)[GRole]['reads'][number]
    readonly writes: (typeof AGENT_DOCUMENT_KINDS_BY_ROLE)[GRole]['writes'][number]
  }
}

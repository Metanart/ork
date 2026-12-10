import type { TAgentRole } from '../roles/agent-roles.types.js'

export type TAgentTool =
  /** Finishes a document of the session after checking it, so that it can no longer be changed. */
  | 'finish-document'
  /** Submits the verdict of a reviewer on finished findings, so that it can no longer be changed. */
  | 'submit-verdict'

export type TAgentToolsByRole = Readonly<Record<TAgentRole, readonly TAgentTool[]>>

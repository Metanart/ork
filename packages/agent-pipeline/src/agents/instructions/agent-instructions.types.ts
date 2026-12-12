import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

import type { TGivenDocument } from '../given-documents/given-documents.types.js'
import type { TCommandShell } from '../workspace/session-workspace.types.js'

export type TBuildAgentInstructionsOptions = {
  readonly agentPreset: TAgentPreset
  readonly hasWorkDirectory: boolean
  readonly commandShell: TCommandShell
  readonly isWorkDirectoryGitRepository: boolean
}

export type TBuildSessionInstructionsOptions = {
  readonly givenDocuments: readonly TGivenDocument[]
  readonly givenDocumentInstructions?: string
  readonly limitInstructions: readonly string[]
}

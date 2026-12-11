import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

import type { TCommandShell } from '../workspace/session-workspace.types.js'

export type TBuildAgentInstructionsOptions = {
  readonly agentPreset: TAgentPreset
  readonly hasWorkDirectory: boolean
  readonly givenDocumentNames: readonly string[]
  readonly commandShell: TCommandShell
  readonly isWorkDirectoryGitRepository: boolean
}

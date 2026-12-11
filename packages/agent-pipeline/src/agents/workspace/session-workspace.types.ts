import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

export type TCreateSessionWorkspaceOptions = {
  readonly sessionDirectory: string
  readonly workDirectory: string | undefined
  readonly agentPreset: TAgentPreset
  readonly hasGivenDocuments: boolean
}

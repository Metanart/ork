import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

export type TBuildAgentInstructionsOptions = {
  readonly agentPreset: TAgentPreset
  readonly hasWorkDirectory: boolean
  readonly givenDocumentNames: readonly string[]
}

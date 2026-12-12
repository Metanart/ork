import type {
  TAgentPresetBuildOptions,
  TAgentPresetDefinition
} from '../agent/presets/agent-presets.types.js'
import type { TAgentRole } from '../agent/roles/agent-roles.types.js'
import type { TDocumentKindFormDefinitionByKind } from '../document/presets/document-kind-presets.types.js'
import type { TPipelinePresetDefinition } from '../pipeline/presets/pipeline-presets.types.js'

export type TAgentRolePresetDefinition<GModelName extends string = string> = Omit<
  TAgentPresetDefinition<GModelName>,
  'role'
>

export type TAgentRolePresetDefinitionByRole<GModelName extends string = string> = Readonly<
  Partial<Record<TAgentRole, TAgentRolePresetDefinition<GModelName>>>
>

export type TAgentPresetDefinitionByName<GModelName extends string = string> = Readonly<
  Record<string, TAgentPresetDefinition<GModelName>>
>

export type TPipelinePresetDefinitionByName = Readonly<Record<string, TPipelinePresetDefinition>>

export type TAgentPipelineBuilderConfigBuildOptions<GModelName extends string = string> = Omit<
  TAgentPresetBuildOptions<GModelName>,
  'documentKindForms'
>

export type TAgentPipelineBuilderConfig<GModelName extends string = string> = {
  outputDirectory?: string
  buildOptions?: TAgentPipelineBuilderConfigBuildOptions<GModelName>
  rolePresets?: TAgentRolePresetDefinitionByRole<GModelName>
  agentPresets?: TAgentPresetDefinitionByName<GModelName>
  documentKindForms?: TDocumentKindFormDefinitionByKind
  pipelinePresets?: TPipelinePresetDefinitionByName
}

export type TAgentPipelineBuilderConfigLoadOptions = {
  configFilePath?: string
  workingDirectory?: string
}

export type TAgentPipelineBuilderConfigLoadResult = {
  config: TAgentPipelineBuilderConfig
  configFilePath: string
}

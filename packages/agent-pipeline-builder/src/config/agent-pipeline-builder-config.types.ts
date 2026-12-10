import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition
} from '../agent/presets/agent-presets.types.js'
import type { TAgentRole } from '../agent/roles/agent-roles.types.js'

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

export type TAgentPipelineBuilderConfig<GModelName extends string = string> = {
  outputDirectory?: string
  buildOptions?: TAgentPresetBuildOptions<GModelName>
  rolePresets?: TAgentRolePresetDefinitionByRole<GModelName>
  agentPresets?: TAgentPresetDefinitionByName<GModelName>
}

export type TAgentPipelineBuilderConfigLoadOptions = {
  configFilePath?: string
  workingDirectory?: string
}

export type TAgentPipelineBuilderConfigLoadResult = {
  config: TAgentPipelineBuilderConfig
  configFilePath: string
}

export type TAgentPresetByName<GModelName extends string = string> = Readonly<
  Record<string, TAgentPreset<GModelName>>
>

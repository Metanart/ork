import type {
  TAgentPreset,
  TAgentPresetBuildOptions,
  TAgentPresetDefinition
} from '../agent/presets/agent-presets.types.js'
import { buildAgentPreset } from '../agent/presets/build-agent-preset.js'
import { mergeAgentPresetDefinitions } from '../agent/presets/merge-agent-preset-definitions.js'
import type { TDefaultAgentRoleModelName } from '../agent/presets/roles/agent-preset-definition-by-role.types.js'
import { AGENT_ROLES } from '../agent/roles/agent-roles.js'
import type { TAgentRole } from '../agent/roles/agent-roles.types.js'
import { buildRecordFromKeys } from '../shared/records/build-record-from-keys.js'

import type {
  TAgentPipelineBuilderConfig,
  TAgentPresetByName,
  TAgentPresetDefinitionByName
} from './agent-pipeline-builder-config.types.js'
import { assertAgentPipelineBuilderConfig } from './assert-agent-pipeline-builder-config.js'

function resolveAgentPresetDefinitionByName<GModelName extends string>(
  config: TAgentPipelineBuilderConfig<GModelName>
): TAgentPresetDefinitionByName<GModelName> {
  if (config.agentPresets !== undefined) {
    return config.agentPresets
  }

  return buildRecordFromKeys<TAgentRole, TAgentPresetDefinition<GModelName>>(
    AGENT_ROLES,
    (role) => ({ role })
  )
}

function resolveAgentPresetBuildOptions<GModelName extends string>(
  config: TAgentPipelineBuilderConfig<GModelName>
): TAgentPresetBuildOptions<GModelName> {
  if (config.documentKindForms === undefined) {
    return config.buildOptions ?? {}
  }

  return { ...config.buildOptions, documentKindForms: config.documentKindForms }
}

function buildAgentPresetFromConfig<GModelName extends string>(
  agentPresetDefinition: TAgentPresetDefinition<GModelName>,
  config: TAgentPipelineBuilderConfig<GModelName>
): TAgentPreset<GModelName | TDefaultAgentRoleModelName> {
  const rolePresetDefinition = {
    ...config.rolePresets?.[agentPresetDefinition.role],
    role: agentPresetDefinition.role
  }

  return buildAgentPreset(
    mergeAgentPresetDefinitions(rolePresetDefinition, agentPresetDefinition),
    resolveAgentPresetBuildOptions(config)
  )
}

export function buildAgentPresetsFromConfig<GModelName extends string = string>(
  config: TAgentPipelineBuilderConfig<GModelName>
): TAgentPresetByName<GModelName | TDefaultAgentRoleModelName> {
  const checkedConfig: unknown = config

  assertAgentPipelineBuilderConfig(checkedConfig)

  const agentPresetEntries = Object.entries(resolveAgentPresetDefinitionByName(config)).map(
    ([agentPresetName, agentPresetDefinition]) =>
      [agentPresetName, buildAgentPresetFromConfig(agentPresetDefinition, config)] as const
  )

  return Object.fromEntries(agentPresetEntries)
}

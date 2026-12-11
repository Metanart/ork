import type { TAgentPresetByName } from '../agent/presets/agent-presets.types.js'
import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'
import { buildPipelinePreset } from '../pipeline/presets/build-pipeline-preset.js'
import type {
  TPipelinePreset,
  TPipelinePresetByName,
  TPipelinePresetDefinition
} from '../pipeline/presets/pipeline-presets.types.js'

import type { TAgentPipelineBuilderConfig } from './agent-pipeline-builder-config.types.js'
import { assertAgentPipelineBuilderConfig } from './assert-agent-pipeline-builder-config.js'
import { buildAgentPresetsFromConfig } from './build-agent-presets-from-config.js'

function buildPipelinePresetFromConfig(
  pipelinePresetName: string,
  pipelinePresetDefinition: TPipelinePresetDefinition,
  agentPresetByName: TAgentPresetByName
): TPipelinePreset {
  try {
    return buildPipelinePreset(pipelinePresetDefinition, agentPresetByName)
  } catch (error) {
    if (!(error instanceof AgentPipelineBuilderError)) {
      throw error
    }

    throw new AgentPipelineBuilderError({
      code: error.code,
      message: error.message,
      details: { pipelinePresetName, ...error.details },
      problems: error.problems,
      cause: error
    })
  }
}

export function buildPipelinePresetsFromConfig(
  config: TAgentPipelineBuilderConfig
): TPipelinePresetByName {
  const checkedConfig: unknown = config

  assertAgentPipelineBuilderConfig(checkedConfig)

  const agentPresetByName = buildAgentPresetsFromConfig(config)
  const pipelinePresetEntries = Object.entries(config.pipelinePresets ?? {}).map(
    ([pipelinePresetName, pipelinePresetDefinition]) =>
      [
        pipelinePresetName,
        buildPipelinePresetFromConfig(
          pipelinePresetName,
          pipelinePresetDefinition,
          agentPresetByName
        )
      ] as const
  )

  return Object.fromEntries(pipelinePresetEntries)
}

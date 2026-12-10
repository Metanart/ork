import type { TAgentPipelineBuilderConfig } from './agent-pipeline-builder-config.types.js'

export function defineAgentPipelineBuilderConfig<GModelName extends string = string>(
  config: TAgentPipelineBuilderConfig<GModelName>
): TAgentPipelineBuilderConfig<GModelName> {
  return config
}

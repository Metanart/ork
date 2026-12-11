import type { TAgentPresetByName } from '../../agent/presets/agent-presets.types.js'
import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'

import { buildPipelineCyclePreset } from './build-pipeline-cycle-preset.js'
import type {
  TPipelineCyclePresetDefinition,
  TPipelinePreset,
  TPipelinePresetDefinition
} from './pipeline-presets.types.js'

function assertUniquePipelineCycleNames(
  cycleDefinitions: readonly TPipelineCyclePresetDefinition[]
): void {
  const repeatedCycleDefinition = cycleDefinitions.find(
    (cycleDefinition, cycleIndex) =>
      cycleDefinitions.findIndex(
        (otherCycleDefinition) => otherCycleDefinition.name === cycleDefinition.name
      ) !== cycleIndex
  )

  if (repeatedCycleDefinition !== undefined) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-cycle-name-repeated',
      message: 'Two cycles of the pipeline have the same name: give each cycle a name of its own.',
      details: { cycleName: repeatedCycleDefinition.name }
    })
  }
}

export function buildPipelinePreset(
  definition: TPipelinePresetDefinition,
  agentPresetByName: TAgentPresetByName
): TPipelinePreset {
  assertUniquePipelineCycleNames(definition.cycles)

  return {
    cycles: definition.cycles.map((cycleDefinition, cycleIndex) =>
      buildPipelineCyclePreset({
        cycleDefinition,
        earlierCycleDefinitions: definition.cycles.slice(0, cycleIndex),
        agentPresetByName
      })
    )
  }
}

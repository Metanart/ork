import type { TAgentPresetBuildOptions } from '../presets/agent-presets.types.js'

import type { TAgentCapability } from './agent-capabilities.types.js'
import { DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS } from './agent-capability-instructions.js'

function selectFileCapability(capabilities: readonly TAgentCapability[]): TAgentCapability | null {
  if (capabilities.includes('write-files')) {
    return 'write-files'
  }
  if (capabilities.includes('read-files')) {
    return 'read-files'
  }
  return null
}

export function buildAgentWorkFolderInstructions(
  capabilities: readonly TAgentCapability[],
  options: TAgentPresetBuildOptions
): string | null {
  const instructionsByCapability = {
    ...DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS,
    ...options.capabilityInstructions
  }
  const fileCapability = selectFileCapability(capabilities)
  const shownCapabilities = [
    ...(fileCapability === null ? [] : [fileCapability]),
    ...(capabilities.includes('run-commands') ? (['run-commands'] as const) : [])
  ]
  if (shownCapabilities.length === 0) {
    return null
  }
  return shownCapabilities.map((capability) => instructionsByCapability[capability]).join(' ')
}

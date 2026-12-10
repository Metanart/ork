import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const ARCHITECT_AGENT_PRESET_DEFINITION = {
  role: 'architect',
  model: { effort: 'high' },
  tools: ['finish-document'],
  writtenDocumentKinds: ['design', 'findings']
} as const satisfies TAgentPresetDefinition

import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const MANAGER_AGENT_PRESET_DEFINITION = {
  role: 'manager',
  model: { effort: 'medium' },
  tools: ['finish-document'],
  writtenDocumentKinds: ['task', 'plan', 'design']
} as const satisfies TAgentPresetDefinition

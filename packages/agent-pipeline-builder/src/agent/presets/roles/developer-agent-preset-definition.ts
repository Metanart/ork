import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const DEVELOPER_AGENT_PRESET_DEFINITION = {
  role: 'developer',
  model: { effort: 'medium' },
  tools: ['finish-document'],
  writtenDocumentKinds: ['report', 'handover']
} as const satisfies TAgentPresetDefinition

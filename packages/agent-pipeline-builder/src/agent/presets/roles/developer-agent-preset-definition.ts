import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const DEVELOPER_AGENT_PRESET_DEFINITION = {
  role: 'developer',
  model: { tier: 'balanced', effort: 'medium' },
  tools: ['finish-document'],
  capabilities: ['read-files', 'write-files', 'run-commands'],
  writtenDocumentKinds: ['report', 'handover'],
  step: { limits: { 'input-token-count': 160_000 } }
} as const satisfies TAgentPresetDefinition

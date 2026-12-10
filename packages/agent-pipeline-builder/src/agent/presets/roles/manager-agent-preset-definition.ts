import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const MANAGER_AGENT_PRESET_DEFINITION = {
  role: 'manager',
  model: { tier: 'balanced', effort: 'medium' },
  tools: ['finish-document'],
  capabilities: ['read-files'],
  writtenDocumentKinds: ['task', 'plan', 'design'],
  step: { limits: { 'input-token-count': 80_000 } }
} as const satisfies TAgentPresetDefinition

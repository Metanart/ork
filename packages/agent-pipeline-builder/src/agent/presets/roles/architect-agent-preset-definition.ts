import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const ARCHITECT_AGENT_PRESET_DEFINITION = {
  role: 'architect',
  model: { tier: 'strong', effort: 'high' },
  tools: ['finish-document'],
  capabilities: ['read-files'],
  writtenDocumentKinds: ['design', 'findings', 'handover'],
  step: { limits: { 'input-token-count': 160_000 } }
} as const satisfies TAgentPresetDefinition

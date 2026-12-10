import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const REVIEWER_AGENT_PRESET_DEFINITION = {
  role: 'reviewer',
  model: { tier: 'strong', effort: 'high' },
  tools: ['finish-document', 'submit-verdict'],
  capabilities: ['read-files', 'run-commands'],
  writtenDocumentKinds: ['findings', 'handover'],
  step: { limits: { 'input-token-count': 120_000 } }
} as const satisfies TAgentPresetDefinition

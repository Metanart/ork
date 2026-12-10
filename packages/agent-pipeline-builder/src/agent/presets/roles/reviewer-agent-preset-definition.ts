import type { TAgentPresetDefinition } from '../agent-presets.types.js'

export const REVIEWER_AGENT_PRESET_DEFINITION = {
  role: 'reviewer',
  model: { effort: 'high' },
  tools: ['finish-document', 'submit-verdict'],
  writtenDocumentKinds: ['findings', 'handover']
} as const satisfies TAgentPresetDefinition

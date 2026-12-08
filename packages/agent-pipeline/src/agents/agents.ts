import type { Agent } from '@mastra/core/agent'

import { DEVELOPER_AGENT_PRESET } from './presets/developer-agent-preset.js'
import { REVIEWER_AGENT_PRESET } from './presets/reviewer-agent-preset.js'
import { createAgentFromPreset } from './create-agent-from-preset.js'

const AGENT_PRESETS = [DEVELOPER_AGENT_PRESET, REVIEWER_AGENT_PRESET] as const

export const agents: Readonly<Record<string, Agent>> = Object.fromEntries(
  AGENT_PRESETS.map((preset) => [preset.id, createAgentFromPreset(preset)])
)

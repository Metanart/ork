import { AGENT_DEFINITIONS } from './agent-definitions.js'
import { AGENT_LIMITS } from './agent-limits.js'
import { createAgents } from './create-agents.js'

export const agents = createAgents(AGENT_DEFINITIONS, AGENT_LIMITS)

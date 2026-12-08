import type { TAgentScopeNames } from '../types/agent-scope-name.types.js'

export const AGENT_SCOPE_NAMES = {
  task: 'this task',
  session: 'this session',
  step: 'this step',
  tool: 'this tool call'
} as const satisfies TAgentScopeNames

import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'

export const AGENT_PRESET_SCOPES = [
  'session',
  'step',
  'tool'
] as const satisfies readonly TAgentScope[]

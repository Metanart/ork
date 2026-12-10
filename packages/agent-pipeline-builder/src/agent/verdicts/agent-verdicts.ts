import type { TAgentVerdict } from './agent-verdicts.types.js'

export const AGENT_VERDICTS = [
  'approved',
  'changes-required'
] as const satisfies readonly TAgentVerdict[]

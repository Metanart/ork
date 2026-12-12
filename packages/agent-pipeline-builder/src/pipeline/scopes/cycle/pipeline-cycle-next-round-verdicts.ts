import type { TAgentVerdict } from '../../../agent/verdicts/agent-verdicts.types.js'

export const PIPELINE_CYCLE_NEXT_ROUND_VERDICTS = [
  'changes-required'
] as const satisfies readonly TAgentVerdict[]

import type { TAgentLimit } from '../../agent-limit/types/agent-limit.types.js'

import type { AGENT_STOP_EFFECTS_BY_LIMIT } from './agent-stop-effect-by-limit.js'

export type TAgentStopEffectByLimit = {
  readonly [GLimit in TAgentLimit]: (typeof AGENT_STOP_EFFECTS_BY_LIMIT)[GLimit][number]
}

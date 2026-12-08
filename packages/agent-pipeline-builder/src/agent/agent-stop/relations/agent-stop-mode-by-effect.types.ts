import type { TAgentStopEffect } from '../types/agent-stop-effect.types.js'

import type { AGENT_STOP_MODES_BY_EFFECT } from './agent-stop-mode-by-effect.js'

export type TAgentStopModeByEffect = {
  readonly [GEffect in TAgentStopEffect]: (typeof AGENT_STOP_MODES_BY_EFFECT)[GEffect][number]
}

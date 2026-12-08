import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'

import type { AGENT_STOP_EFFECTS_BY_SCOPE } from './agent-stop-effect-by-scope.js'

export type TAgentStopEffectByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_STOP_EFFECTS_BY_SCOPE)[GScope][number]
}

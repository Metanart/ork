import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentStopEffect } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-effect.types.js'

export const AGENT_STOP_EFFECTS_BY_SCOPE = {
  task: ['interrupt-current', 'end-after-current', 'skip-next'],
  session: ['interrupt-current', 'end-after-current'],
  step: ['interrupt-current', 'end-after-current', 'truncate-current', 'skip-next'],
  tool: ['interrupt-current', 'truncate-current']
} as const satisfies Readonly<Record<TAgentScope, readonly TAgentStopEffect[]>>

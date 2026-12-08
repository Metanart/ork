import type { TAgentScopePhase } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentStopHandler } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'

export const AGENT_STOP_HANDLERS_BY_PHASE = {
  preparation: [],
  admission: [],
  execution: ['warn-before-stop', 'let-running-action-finish', 'drop-incomplete-action'],
  completion: ['write-handover', 'check-consistency'],
  closing: ['record-stop', 'keep-partial-result', 'discard-result']
} as const satisfies Readonly<Record<TAgentScopePhase, readonly TAgentStopHandler[]>>

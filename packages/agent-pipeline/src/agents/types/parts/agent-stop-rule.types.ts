import type { TAgentScope, TAgentScopePhase } from '../base/agent-scope.types.js'
import type { TAgentStopEffectByScope } from '../relations/agent-stop-effect-by-scope.types.js'
import type { TAgentStopHandlerByMode } from '../relations/agent-stop-handler-by-mode.types.js'
import type { TAgentStopHandlerByPhase } from '../relations/agent-stop-handler-by-phase.types.js'
import type { TAgentStopHandlerByScope } from '../relations/agent-stop-handler-by-scope.types.js'
import type { TAgentStopModeByScope } from '../relations/agent-stop-mode-by-scope.types.js'

export type TAgentStopHandlers<
  GScope extends TAgentScope,
  GMode extends TAgentStopModeByScope[GScope]
> = {
  readonly [
    GPhase in TAgentScopePhase as [TAgentStopHandlerByPhase[GPhase]] extends [never]
      ? never
      : GPhase
  ]?: readonly (TAgentStopHandlerByPhase[GPhase] & TAgentStopHandlerByScope[GScope])[]
} & {
  readonly afterStop?: readonly (TAgentStopHandlerByMode[GMode] &
    TAgentStopHandlerByScope[GScope])[]
}

export type TAgentStopRule<GScope extends TAgentScope> = {
  readonly [GMode in TAgentStopModeByScope[GScope]]: {
    readonly mode: GMode
    readonly effect: TAgentStopEffectByScope[GScope]
    readonly handlers: TAgentStopHandlers<GScope, GMode>
  }
}[TAgentStopModeByScope[GScope]]

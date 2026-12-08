import type {
  TAgentScope,
  TAgentScopePhase
} from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentStopHandler } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'
import type { TAgentStopEffectByScope } from '../relations/agent-stop-effect-by-scope.types.js'
import type { TAgentStopHandlerByMode } from '../relations/agent-stop-handler-by-mode.types.js'
import type { TAgentStopHandlerByPhase } from '../relations/agent-stop-handler-by-phase.types.js'
import type { TAgentStopHandlerByScope } from '../relations/agent-stop-handler-by-scope.types.js'
import type { TAgentStopModeByScope } from '../relations/agent-stop-mode-by-scope.types.js'

export type TAgentStopWarningOverride = {
  readonly handler: 'warn-before-stop'
  readonly text: string
}

export type TAgentStopHandlerEntry<GHandler extends TAgentStopHandler> =
  GHandler | ('warn-before-stop' extends GHandler ? TAgentStopWarningOverride : never)

export type TAgentStopHandlers<
  GScope extends TAgentScope,
  GMode extends TAgentStopModeByScope[GScope]
> = {
  readonly [
    GPhase in TAgentScopePhase as [TAgentStopHandlerByPhase[GPhase]] extends [never]
      ? never
      : GPhase
  ]?: readonly TAgentStopHandlerEntry<
    TAgentStopHandlerByPhase[GPhase] & TAgentStopHandlerByScope[GScope]
  >[]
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

import type { TAgentHandlerByMode } from '../../agent-handler/relations/agent-handler-by-mode.types.js'
import type { TAgentHandlerByScope } from '../../agent-handler/relations/agent-handler-by-scope.types.js'
import type { TAgentHandlerByTrigger } from '../../agent-handler/relations/agent-handler-by-trigger.types.js'
import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'
import type { TAgentLimitByScope } from '../../agent-limit/relations/agent-limit-by-scope.types.js'
import type { TAgentLimit, TAgentLimitUnit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopEffectByLimit } from '../../agent-stop/relations/agent-stop-effect-by-limit.types.js'
import type { TAgentStopEffectByScope } from '../../agent-stop/relations/agent-stop-effect-by-scope.types.js'
import type { TAgentStopEffectException } from '../../agent-stop/relations/agent-stop-effect-exception.types.js'
import type { TAgentStopModeByEffect } from '../../agent-stop/relations/agent-stop-mode-by-effect.types.js'
import type { TAgentStopModeByScope } from '../../agent-stop/relations/agent-stop-mode-by-scope.types.js'
import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentStopEffect } from '../../agent-stop/types/agent-stop-effect.types.js'

import type { TAgentPresetScope } from './agent-preset-scope.types.js'

export type TAgentPresetLimitRuleDefinition = Exclude<
  {
    readonly [GScope in TAgentPresetScope]: {
      readonly [GLimit in TAgentLimitByScope[GScope]]: {
        readonly [GEffect in TAgentStopEffectByScope[GScope] & TAgentStopEffectByLimit[GLimit]]: {
          readonly [GMode in TAgentStopModeByScope[GScope] & TAgentStopModeByEffect[GEffect]]: {
            readonly scope: GScope
            readonly limit: GLimit
            readonly value: number
            readonly effect: GEffect
            readonly mode: GMode
            readonly stopHandlers?: readonly {
              readonly handler: TAgentHandlerByScope[GScope] & TAgentHandlerByTrigger['stop']
            }[]
            readonly afterStopHandlers?: readonly {
              readonly handler: TAgentHandlerByScope[GScope] & TAgentHandlerByMode[GMode]
            }[]
          }
        }[TAgentStopModeByScope[GScope] & TAgentStopModeByEffect[GEffect]]
      }[TAgentStopEffectByScope[GScope] & TAgentStopEffectByLimit[GLimit]]
    }[TAgentLimitByScope[GScope]]
  }[TAgentPresetScope],
  TAgentStopEffectException
>

export type TAgentPresetLimitRule = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly value: number
  readonly unit: TAgentLimitUnit
  readonly effect: TAgentStopEffect
  readonly mode: TAgentStopMode
  readonly stopHandlers: readonly {
    readonly handler: TAgentHandler
    readonly phase: TAgentScopePhase
  }[]
  readonly afterStopHandlers: readonly {
    readonly handler: TAgentHandler
  }[]
}

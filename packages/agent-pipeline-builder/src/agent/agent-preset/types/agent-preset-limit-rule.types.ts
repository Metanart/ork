import type { TAgentLimit, TAgentLimitUnit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentStopEffectByScopeAndLimit } from '../../agent-stop/relations/agent-stop-effect-by-scope-and-limit.types.js'
import type { TAgentStopModeByEffect } from '../../agent-stop/relations/agent-stop-mode-by-effect.types.js'
import type { TAgentStopModeByScope } from '../../agent-stop/relations/agent-stop-mode-by-scope.types.js'
import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentStopEffect } from '../../agent-stop/types/agent-stop-effect.types.js'

import type { TAgentPresetScope } from './agent-preset-scope.types.js'

export type TAgentPresetLimitRuleDefinition = {
  readonly [GScope in TAgentPresetScope]: {
    readonly [GLimit in keyof TAgentStopEffectByScopeAndLimit[GScope]]: {
      readonly [GEffect in TAgentStopEffectByScopeAndLimit[GScope][GLimit] & TAgentStopEffect]: {
        readonly scope: GScope
        readonly limit: GLimit
        readonly value: number
        readonly effect: GEffect
        readonly mode: TAgentStopModeByScope[GScope] & TAgentStopModeByEffect[GEffect]
      }
    }[TAgentStopEffectByScopeAndLimit[GScope][GLimit] & TAgentStopEffect]
  }[keyof TAgentStopEffectByScopeAndLimit[GScope]]
}[TAgentPresetScope]

export type TAgentPresetLimitRule = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly value: number
  readonly unit: TAgentLimitUnit
  readonly effect: TAgentStopEffect
  readonly mode: TAgentStopMode
}

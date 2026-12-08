import type { TAgentLimitByScope } from '../../agent-limit/relations/agent-limit-by-scope.types.js'
import type { TAgentLimit, TAgentLimitUnit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentStopEffectByScope } from '../../agent-stop/relations/agent-stop-effect-by-scope.types.js'
import type { TAgentStopModeByScope } from '../../agent-stop/relations/agent-stop-mode-by-scope.types.js'
import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentStopEffect } from '../../agent-stop/types/agent-stop-effect.types.js'

import type { TAgentPresetScope } from './agent-preset-scope.types.js'

export type TAgentPresetLimitRuleDefinition = {
  readonly [GScope in TAgentPresetScope]: {
    readonly scope: GScope
    readonly limit: TAgentLimitByScope[GScope]
    readonly value: number
    readonly effect: TAgentStopEffectByScope[GScope]
    readonly mode: TAgentStopModeByScope[GScope]
  }
}[TAgentPresetScope]

export type TAgentPresetLimitRule = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly value: number
  readonly unit: TAgentLimitUnit
  readonly effect: TAgentStopEffect
  readonly mode: TAgentStopMode
}

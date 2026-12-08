import type { TAgentLimit, TAgentLimitUnit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentStopEffect } from '../../agent-stop/types/agent-stop-effect.types.js'

import type {
  TAgentPresetHandler,
  TAgentPresetOrderedHandler
} from './agent-preset-handler.types.js'
import type { TAgentPresetScope } from './agent-preset-scope.types.js'

export type TAgentPresetLimitRuleDefinition = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly value: number
  readonly effect: TAgentStopEffect
  readonly mode: TAgentStopMode
  readonly thresholdHandlers?: readonly (TAgentPresetHandler & {
    readonly thresholdPercent: number
  })[]
  readonly intervalHandlers?: readonly (TAgentPresetHandler & {
    readonly interval: number
  })[]
  readonly stopHandlers?: readonly TAgentPresetHandler[]
  readonly afterStopHandlers?: readonly TAgentPresetHandler[]
}

export type TAgentPresetLimitRule = {
  readonly scope: TAgentPresetScope
  readonly limit: TAgentLimit
  readonly value: number
  readonly unit: TAgentLimitUnit
  readonly effect: TAgentStopEffect
  readonly mode: TAgentStopMode
  readonly thresholdHandlers: readonly (TAgentPresetHandler & {
    readonly phase: TAgentScopePhase
    readonly thresholdPercent: number
    readonly thresholdValue: number
  })[]
  readonly intervalHandlers: readonly (TAgentPresetHandler & {
    readonly phase: TAgentScopePhase
    readonly interval: number
    readonly intervalUnit: TAgentLimitUnit
  })[]
  readonly stopHandlers: readonly (TAgentPresetHandler & {
    readonly phase: TAgentScopePhase
  })[]
  readonly afterStopHandlers: readonly TAgentPresetOrderedHandler[]
}

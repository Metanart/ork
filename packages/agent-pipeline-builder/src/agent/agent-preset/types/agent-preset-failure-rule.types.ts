import type {
  TAgentPresetHandler,
  TAgentPresetOrderedHandler
} from './agent-preset-handler.types.js'
import type { TAgentPresetScope } from './agent-preset-scope.types.js'

export type TAgentPresetFailureRuleDefinition = {
  readonly scope: TAgentPresetScope
  readonly afterFailureHandlers: readonly TAgentPresetHandler[]
}

export type TAgentPresetFailureRule = {
  readonly scope: TAgentPresetScope
  readonly afterFailureHandlers: readonly TAgentPresetOrderedHandler[]
}

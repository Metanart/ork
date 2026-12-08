import type { TAgentPresetHandler } from './agent-preset-handler.types.js'
import type { TAgentPresetScope } from './agent-preset-scope.types.js'

export type TAgentPresetFailureRule = {
  readonly scope: TAgentPresetScope
  readonly afterFailureHandlers: readonly TAgentPresetHandler[]
}

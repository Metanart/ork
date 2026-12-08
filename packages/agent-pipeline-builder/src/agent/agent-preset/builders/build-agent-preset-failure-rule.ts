import type { TAgentPresetFailureRule } from '../types/agent-preset-failure-rule.types.js'

export function buildAgentPresetFailureRule(
  definition: TAgentPresetFailureRule
): TAgentPresetFailureRule {
  return {
    scope: definition.scope,
    afterFailureHandlers: definition.afterFailureHandlers.map((afterFailureHandler) => ({
      ...afterFailureHandler
    }))
  }
}

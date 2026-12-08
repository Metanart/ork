import type {
  TAgentPresetFailureRule,
  TAgentPresetFailureRuleDefinition
} from '../types/agent-preset-failure-rule.types.js'

import { buildAgentPresetOrderedHandlers } from './build-agent-preset-ordered-handlers.js'

export function buildAgentPresetFailureRule(
  definition: TAgentPresetFailureRuleDefinition
): TAgentPresetFailureRule {
  return {
    scope: definition.scope,
    afterFailureHandlers: buildAgentPresetOrderedHandlers(definition.afterFailureHandlers)
  }
}

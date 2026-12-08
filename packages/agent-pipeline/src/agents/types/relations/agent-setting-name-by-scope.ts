import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentSettings } from '../../../../../agent-pipeline-builder/src/agent/agent-settings.types.js'

export const AGENT_SETTING_NAMES_BY_SCOPE = {
  task: [],
  session: [
    'effort',
    'thinkingDisplay',
    'activeToolNames',
    'toolChoice',
    'canCallToolsInParallel',
    'outputSchema',
    'taskBudgetTokenCount',
    'promptCacheLifetimeMinutes',
    'compactionTriggerTokenCount',
    'shouldClearOldToolResults',
    'speed',
    'refusalFallbackModels',
    'inferenceGeography',
    'stopSequences'
  ],
  step: [
    'effort',
    'activeToolNames',
    'toolChoice',
    'canCallToolsInParallel',
    'outputSchema',
    'stopSequences'
  ],
  tool: []
} as const satisfies Readonly<Record<TAgentScope, readonly (keyof TAgentSettings)[]>>

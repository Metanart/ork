import type { TAgentSessionStepLimitWarningInstructions } from './agent-step-limits.types.js'

export const DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_BEFORE_COMPACTION_INSTRUCTIONS = {
  'input-token-count':
    'The conversation is close to its size limit and will soon be replaced with a summary of it. The summary keeps the task, the decisions and the state of the work, and loses the details. Write the details that you must keep into your documents now.'
} as const satisfies TAgentSessionStepLimitWarningInstructions

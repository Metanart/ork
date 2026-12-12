import type { TAgentSessionStepLimitWarningInstructions } from './agent-step-limits.types.js'

export const DEFAULT_AGENT_SESSION_STEP_LIMIT_WARNING_INSTRUCTIONS = {
  'input-token-count':
    'The conversation is close to its size limit, and a step that receives a conversation over the limit does not run. Write what you must keep into your documents now and finish the work that you can finish.'
} as const satisfies TAgentSessionStepLimitWarningInstructions

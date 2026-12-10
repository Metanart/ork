import type { TAgentSessionStepLimitInstructions } from './agent-step-limits.types.js'

export const DEFAULT_AGENT_SESSION_STEP_LIMIT_INSTRUCTIONS = {
  duration:
    'Each step of yours, your answer and the tool calls in it, has a time limit. Do not put several long tool calls into one answer.',
  'token-count':
    'Each step of yours has a limit on its tokens, the conversation it receives and your answer together. Keep both short.',
  cost: 'Each step of yours has a limit on the money it spends. A step costs more as the conversation grows, so keep the conversation short.',
  'tool-call-count':
    'One answer of yours may hold a limited number of tool calls. Split a larger batch of calls over several answers.',
  'input-token-count':
    'The conversation that each step of yours receives has a size limit. The results of your tool calls stay in the conversation, so ask a tool only for what you need, and write what you must keep into your documents.',
  'output-token-count':
    'Each answer of yours has a size limit, and your thinking and the inputs of your tool calls count too. Write a long file in several parts.'
} as const satisfies TAgentSessionStepLimitInstructions

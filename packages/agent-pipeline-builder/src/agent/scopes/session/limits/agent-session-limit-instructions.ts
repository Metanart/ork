import type { TAgentSessionLimitInstructions } from './agent-session-limits.types.js'

export const DEFAULT_AGENT_SESSION_LIMIT_INSTRUCTIONS = {
  duration:
    'Your session has a time limit. Do the main part of the task first and keep your documents up to date as you go.',
  'token-count':
    'Your session has a limit on its tokens, input and output together. Every step sends the whole conversation again, so read only the files and the parts of them that you need.',
  cost: 'Your session has a limit on the money it spends. A long conversation makes every next step cost more, so do not fill it with output that you do not need.',
  'agent-step-count':
    'Your session has a limit on its steps, and every answer of yours is one step. Make the tool calls that do not depend on each other in one answer.',
  'tool-call-count':
    'Your session has a limit on its tool calls, in all your answers together. Get what you need in one call where you can: one search instead of several narrow ones, one read of a larger part of a file instead of many small ones.',
  'repeated-agent-step-count':
    'Your session is stopped when you make the same step several times in a row. When an action gives the same result twice, try another way or report what blocks you.',
  'subagent-depth':
    'There is a limit on how deep subagents may start subagents of their own. Start a subagent only for work that you cannot do in your own session.'
} as const satisfies TAgentSessionLimitInstructions

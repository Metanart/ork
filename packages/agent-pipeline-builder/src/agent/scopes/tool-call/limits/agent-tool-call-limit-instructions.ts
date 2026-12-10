import type { TAgentToolCallLimitInstructions } from './agent-tool-call-limits.types.js'

export const DEFAULT_AGENT_TOOL_CALL_LIMIT_INSTRUCTIONS = {
  duration:
    'Each tool call of yours has a time limit, and a call that runs longer is stopped. Do not start commands that wait for input or never end.',
  'token-count':
    'A tool call that starts a subagent has a limit on the tokens the subagent spends. Give the subagent a narrow task.',
  cost: 'A tool call that spends money, by a subagent or by a paid service, has a limit on its cost. Make such a call only when the task needs it.',
  'tool-result-token-count':
    'The result of each tool call of yours has a size limit, and what goes over it is cut off. Ask for a part of a file or filter the output of a command, so that the result fits.'
} as const satisfies TAgentToolCallLimitInstructions

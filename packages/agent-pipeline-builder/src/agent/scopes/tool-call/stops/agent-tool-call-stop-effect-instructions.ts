import type { TAgentToolCallStopEffectInstructions } from './agent-tool-call-stop-effects.types.js'

export const DEFAULT_AGENT_TOOL_CALL_STOP_EFFECT_INSTRUCTIONS = {
  interrupt:
    'A tool call of yours may be cut off before it ends, and a change it was making may stay half done. After a call that was cut off, check the state of the work before you go on.',
  'truncate-tool-result':
    'The result of a tool call of yours will be cut off where it reaches the limit, and you see only what comes before. Ask for less at a time, so that nothing you need is cut off.'
} as const satisfies TAgentToolCallStopEffectInstructions

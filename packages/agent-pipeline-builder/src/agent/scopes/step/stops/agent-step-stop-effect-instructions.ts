import type { TAgentSessionStepStopEffectInstructions } from './agent-step-stop-effects.types.js'

export const DEFAULT_AGENT_SESSION_STEP_STOP_EFFECT_INSTRUCTIONS = {
  interrupt:
    'Your step may be cut off in the middle of your answer or of a tool call, and a change that a tool was making may stay half done. Start no long tool call now.',
  'end-after-tool-call':
    'The tool calls of your answer that already run will not be cut off, but no further one starts. Put the tool calls that matter most first.',
  'skip-tool-call':
    'A tool call of your answer may be skipped, and the tool calls after it still run. Make no tool call depend on another one in the same answer.',
  'truncate-answer':
    'Your answer will be cut off where it reaches the limit, and only what comes before is kept. Write what matters first and keep it short.'
} as const satisfies TAgentSessionStepStopEffectInstructions

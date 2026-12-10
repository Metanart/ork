import type { TAgentSessionStopEffectInstructions } from './agent-session-stop-effects.types.js'

export const DEFAULT_AGENT_SESSION_STOP_EFFECT_INSTRUCTIONS = {
  interrupt:
    'Your session may be cut off in the middle of a step, and what you have not saved is lost. Save your work now.',
  'end-after-agent-step':
    'Your session will end between two steps: the step you are in is not cut off, but no next one starts. Bring your work to a state you can leave and update your documents in this step.'
} as const satisfies TAgentSessionStopEffectInstructions

import type { TAgentStopEffectWarnings } from '../types/agent-stop-effect-warning.types.js'

export const AGENT_STOP_EFFECT_WARNINGS = {
  'interrupt-current':
    'You may be cut off in the middle of an action, and what you have not saved is lost. Save your work now.',
  'end-after-current':
    'The action you are in will not be cut off, but nothing new will start after it. Finish the action you are in and start nothing new.',
  'truncate-current':
    'What you write will be cut off where it reaches the limit, and only what comes before is kept. Write what matters first and keep it short.',
  'skip-next':
    'The next part of the work will be skipped, and the work after it goes on. Start nothing that depends on the skipped part.'
} as const satisfies TAgentStopEffectWarnings

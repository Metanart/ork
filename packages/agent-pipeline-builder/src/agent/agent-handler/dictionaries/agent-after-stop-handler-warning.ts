import type { TAgentAfterStopHandlerWarnings } from '../types/agent-after-stop-handler-warning.types.js'

export const AGENT_AFTER_STOP_HANDLER_WARNINGS = {
  'resume-current': 'You then go on from where you stopped, with everything you know now.',
  'resume-with-instruction': 'You then go on from where you stopped, with a new instruction.',
  'reconstruct-handover':
    'A handover is then written from the journal and your changes. Leave no change half done, so that your changes show what is done.',
  'check-consistency': 'Your work is then checked for consistency. Leave no change half done.',
  'roll-back-to-checkpoint':
    'Your work then goes back to its last checkpoint, and what you did after it is lost.',
  'compensate-actions':
    'Your actions that cannot be undone are then reversed by other actions. Start no action that cannot be undone.',
  'start-next-from-handover':
    'If the work is not done, a new session then goes on with it from your handover and knows nothing of your work but your files.',
  retry: 'The work then starts again from its beginning.',
  escalate:
    'If the work is not done, whoever is above you, a person or an agent, then takes it over from your documents.'
} as const satisfies TAgentAfterStopHandlerWarnings

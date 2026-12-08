import type { TAgentStopModeWarnings } from '../types/agent-stop-mode-warning.types.js'

export const AGENT_STOP_MODE_WARNINGS = {
  pause: 'will be paused and can go on later from where it stopped.',
  stop: 'will be stopped and will not go on.'
} as const satisfies TAgentStopModeWarnings

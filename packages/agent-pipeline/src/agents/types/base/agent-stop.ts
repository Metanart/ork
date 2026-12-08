import type { TAgentStopMode } from './agent-stop.types.js'

export const AGENT_STOP_MODE_WARNINGS: Readonly<Record<TAgentStopMode, string>> = {
  pause: 'will be paused and can go on later from where it stopped.',
  stop: 'will be stopped and will not go on.'
}

import type { TAgentAfterStopHandler } from '../relations/agent-handler-by-mode.types.js'

export type TAgentAfterStopHandlerWarnings = Readonly<Record<TAgentAfterStopHandler, string>>

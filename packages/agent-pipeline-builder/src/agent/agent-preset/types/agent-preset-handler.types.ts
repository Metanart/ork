import type { TAgentHandler } from '../../agent-handler/types/agent-handler.types.js'
import type { TAgentHandlerParameter } from '../../agent-handler/types/agent-handler-parameter.types.js'

export type TAgentPresetHandler = {
  readonly handler: TAgentHandler
} & Readonly<Partial<Record<TAgentHandlerParameter, number>>>

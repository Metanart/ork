import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { findStopHandlerWithoutRepeat } from '../../shared/stops/find-stop-handler-without-repeat.js'
import type {
  TStopHandlerSetting,
  TStopHandlerSettings
} from '../../shared/stops/stop-handlers.types.js'

import type { TPipelineStopHandlersResolveParameters } from './pipeline-presets.types.js'

export function resolvePipelineStopHandlers<GHandlerSetting extends TStopHandlerSetting<string>>({
  defaultStopHandlers,
  customStopHandlers,
  scopeDetails
}: TPipelineStopHandlersResolveParameters<GHandlerSetting>): TStopHandlerSettings<GHandlerSetting> {
  const stopHandlers = { ...defaultStopHandlers, ...customStopHandlers }
  const handlerWithoutRepeat = findStopHandlerWithoutRepeat(stopHandlers)

  if (handlerWithoutRepeat !== undefined) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-stop-handler-without-repeat',
      message:
        'A stop handler waits for a repeat that its list does not have: put a repeat at or after a handler that runs while repeats remain and before a handler that runs once they are exhausted, or let the handler run always.',
      details: {
        ...scopeDetails,
        trigger: handlerWithoutRepeat.trigger,
        handlerIndex: String(handlerWithoutRepeat.handlerIndex)
      }
    })
  }

  return stopHandlers
}

import {
  STOP_HANDLER_TRIGGERS,
  type TPipelinePreset,
  type TStopHandlerTrigger
} from '@metanart/agent-pipeline-builder'

import { PipelineError } from './pipeline-error.js'
import type { TPipelineErrorDetails, TPipelineStopHandlerScope } from './pipeline-run.types.js'

const SUPPORTED_STEP_STOP_HANDLERS = {
  'after-stop': ['escalate', 'retry', 'start-next-from-handover'],
  'after-failure': ['escalate'],
  'after-incomplete-end': ['escalate', 'retry', 'start-next-from-handover']
} as const satisfies Readonly<Record<TStopHandlerTrigger, readonly string[]>>

const SUPPORTED_SCOPE_STOP_HANDLERS = {
  'after-stop': ['escalate'],
  'after-failure': ['escalate'],
  'after-incomplete-end': ['escalate']
} as const satisfies Readonly<Record<TStopHandlerTrigger, readonly string[]>>

function listStopHandlerScopes(pipelinePreset: TPipelinePreset): TPipelineStopHandlerScope[] {
  return [
    {
      scopeDetails: { scope: 'pipeline' },
      stopHandlers: pipelinePreset.stopHandlers,
      supportedStopHandlers: SUPPORTED_SCOPE_STOP_HANDLERS
    },
    ...pipelinePreset.cycles.flatMap(
      ({ name: cycleName, stopHandlers, round }): TPipelineStopHandlerScope[] => [
        {
          scopeDetails: { scope: 'cycle', cycleName },
          stopHandlers,
          supportedStopHandlers: SUPPORTED_SCOPE_STOP_HANDLERS
        },
        {
          scopeDetails: { scope: 'round', cycleName },
          stopHandlers: round.stopHandlers,
          supportedStopHandlers: SUPPORTED_SCOPE_STOP_HANDLERS
        },
        ...Object.entries(round.steps).map(([stepKind, stepPreset]): TPipelineStopHandlerScope => ({
          scopeDetails: { scope: 'pipeline-step', cycleName, stepKind },
          stopHandlers: stepPreset.stopHandlers,
          supportedStopHandlers: SUPPORTED_STEP_STOP_HANDLERS
        }))
      ]
    )
  ]
}

function findUnsupportedStopHandler(
  pipelinePreset: TPipelinePreset
): TPipelineErrorDetails | undefined {
  return listStopHandlerScopes(pipelinePreset)
    .flatMap(({ scopeDetails, stopHandlers, supportedStopHandlers }) =>
      STOP_HANDLER_TRIGGERS.flatMap((trigger) =>
        stopHandlers[trigger]
          .filter(({ handler }) => !supportedStopHandlers[trigger].includes(handler))
          .map(({ handler }) => ({ ...scopeDetails, trigger, handler }))
      )
    )
    .at(0)
}

export function refuseUnsupportedPipelineStopHandlers(pipelinePreset: TPipelinePreset): void {
  const unsupportedStopHandler = findUnsupportedStopHandler(pipelinePreset)
  if (unsupportedStopHandler === undefined) {
    return
  }
  throw new PipelineError(
    'PIPELINE_STOP_HANDLER_NOT_SUPPORTED',
    `The pipeline preset has a stop handler that the executor does not run: ${JSON.stringify(unsupportedStopHandler)}`,
    unsupportedStopHandler
  )
}

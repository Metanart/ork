import type { TPipelineStepStopHandlerSetting } from '@metanart/agent-pipeline-builder'

import type {
  TCountPipelineStepRepeats,
  TIndexedPipelineStepStopHandler
} from './pipeline-run.types.js'

function isRepeat({ stopHandler }: TIndexedPipelineStepStopHandler): boolean {
  return 'maximumRepeatCount' in stopHandler
}

function canRepeat(
  { stopHandler, handlerIndex }: TIndexedPipelineStepStopHandler,
  countRepeats: TCountPipelineStepRepeats
): boolean {
  return (
    'maximumRepeatCount' in stopHandler &&
    countRepeats(handlerIndex) < stopHandler.maximumRepeatCount
  )
}

function shouldRunStopHandler(
  indexedStopHandlers: readonly TIndexedPipelineStepStopHandler[],
  { stopHandler, handlerIndex }: TIndexedPipelineStepStopHandler,
  countRepeats: TCountPipelineStepRepeats
): boolean {
  switch (stopHandler.runCondition) {
    case 'always':
      return true
    case 'repeats-remain': {
      const nextRepeat = indexedStopHandlers.slice(handlerIndex).find(isRepeat)
      return nextRepeat !== undefined && canRepeat(nextRepeat, countRepeats)
    }
    case 'repeats-exhausted': {
      const previousRepeat = indexedStopHandlers.slice(0, handlerIndex).filter(isRepeat).at(-1)
      return previousRepeat !== undefined && !canRepeat(previousRepeat, countRepeats)
    }
  }
}

export function selectPipelineStepRepeat(
  stopHandlers: readonly TPipelineStepStopHandlerSetting[],
  countRepeats: TCountPipelineStepRepeats
): TIndexedPipelineStepStopHandler | undefined {
  const indexedStopHandlers = stopHandlers.map((stopHandler, handlerIndex) => ({
    stopHandler,
    handlerIndex
  }))
  const runningStopHandler = indexedStopHandlers.find(
    (indexedStopHandler) =>
      shouldRunStopHandler(indexedStopHandlers, indexedStopHandler, countRepeats) &&
      (indexedStopHandler.stopHandler.handler === 'escalate' ||
        canRepeat(indexedStopHandler, countRepeats))
  )
  return runningStopHandler?.stopHandler.handler === 'escalate' ? undefined : runningStopHandler
}

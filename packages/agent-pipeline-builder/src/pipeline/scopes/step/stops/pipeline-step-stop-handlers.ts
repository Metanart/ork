import type {
  TPipelineStepStopHandlerSetting,
  TPipelineStepStopHandlerSettings,
  TPipelineStepStopWorkHandler
} from './pipeline-step-stop-handlers.types.js'

export const PIPELINE_STEP_STOP_WORK_HANDLERS = [
  'check-consistency',
  'reconstruct-handover',
  'keep-partial-result',
  'discard-result',
  'roll-back-to-checkpoint',
  'compensate-actions'
] as const satisfies readonly TPipelineStepStopWorkHandler[]

const START_NEXT_FROM_HANDOVER_TWICE = [
  { handler: 'start-next-from-handover', runCondition: 'repeats-remain', maximumRepeatCount: 2 },
  { handler: 'escalate', runCondition: 'repeats-exhausted' }
] as const satisfies readonly TPipelineStepStopHandlerSetting[]

export const DEFAULT_PIPELINE_STEP_STOP_HANDLERS = {
  'after-stop': START_NEXT_FROM_HANDOVER_TWICE,
  'after-failure': [{ handler: 'escalate', runCondition: 'always' }],
  'after-incomplete-end': START_NEXT_FROM_HANDOVER_TWICE
} as const satisfies TPipelineStepStopHandlerSettings

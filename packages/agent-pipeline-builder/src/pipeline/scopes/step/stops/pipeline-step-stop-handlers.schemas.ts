import { z } from 'zod'

import {
  escalateStopHandlerSettingSchema,
  maximumRepeatCountSchema,
  retryStopHandlerSettingSchema,
  stopHandlerRunConditionSchema
} from '../../../../shared/stops/stop-handlers.schemas.js'

import { PIPELINE_STEP_STOP_WORK_HANDLERS } from './pipeline-step-stop-handlers.js'

const pipelineStepStopWorkHandlerSettingSchema = z.strictObject({
  handler: z.enum(PIPELINE_STEP_STOP_WORK_HANDLERS),
  runCondition: stopHandlerRunConditionSchema
})

const pipelineStepRepeatStopHandlerSettingSchema = z.strictObject({
  handler: z.enum(['resume', 'start-next-from-handover']),
  runCondition: stopHandlerRunConditionSchema,
  maximumRepeatCount: maximumRepeatCountSchema
})

const resumeWithInstructionStopHandlerSettingSchema = z.strictObject({
  handler: z.literal('resume-with-instruction'),
  runCondition: stopHandlerRunConditionSchema,
  maximumRepeatCount: maximumRepeatCountSchema,
  instruction: z.string().min(1)
})

const pipelineStepStopHandlerSettingListSchema = z
  .array(
    z.union([
      escalateStopHandlerSettingSchema,
      retryStopHandlerSettingSchema,
      pipelineStepStopWorkHandlerSettingSchema,
      pipelineStepRepeatStopHandlerSettingSchema,
      resumeWithInstructionStopHandlerSettingSchema
    ])
  )
  .readonly()

export const pipelineStepStopHandlerSettingsSchema = z.strictObject({
  'after-stop': pipelineStepStopHandlerSettingListSchema,
  'after-failure': pipelineStepStopHandlerSettingListSchema,
  'after-incomplete-end': pipelineStepStopHandlerSettingListSchema
})

export const pipelineStepStopHandlerSettingsDefinitionSchema = z.strictObject({
  'after-stop': pipelineStepStopHandlerSettingListSchema.exactOptional(),
  'after-failure': pipelineStepStopHandlerSettingListSchema.exactOptional(),
  'after-incomplete-end': pipelineStepStopHandlerSettingListSchema.exactOptional()
})

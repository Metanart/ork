import { z } from 'zod'

export const stopHandlerRunConditionSchema = z.enum([
  'always',
  'repeats-remain',
  'repeats-exhausted'
])

export const maximumRepeatCountSchema = z.int().positive()

export const escalateStopHandlerSettingSchema = z.strictObject({
  handler: z.literal('escalate'),
  runCondition: stopHandlerRunConditionSchema
})

export const retryStopHandlerSettingSchema = z.strictObject({
  handler: z.literal('retry'),
  runCondition: stopHandlerRunConditionSchema,
  maximumRepeatCount: maximumRepeatCountSchema
})

const commonStopHandlerSettingListSchema = z
  .array(
    z.discriminatedUnion('handler', [
      escalateStopHandlerSettingSchema,
      retryStopHandlerSettingSchema
    ])
  )
  .readonly()

export const commonStopHandlerSettingsSchema = z.strictObject({
  'after-stop': commonStopHandlerSettingListSchema,
  'after-failure': commonStopHandlerSettingListSchema,
  'after-incomplete-end': commonStopHandlerSettingListSchema
})

export const commonStopHandlerSettingsDefinitionSchema = z.strictObject({
  'after-stop': commonStopHandlerSettingListSchema.exactOptional(),
  'after-failure': commonStopHandlerSettingListSchema.exactOptional(),
  'after-incomplete-end': commonStopHandlerSettingListSchema.exactOptional()
})

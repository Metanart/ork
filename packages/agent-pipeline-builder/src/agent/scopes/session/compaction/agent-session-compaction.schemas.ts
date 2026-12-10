import { z } from 'zod'

import {
  limitThresholdRatioSchema,
  limitThresholdSchema
} from '../../../../shared/limits/limits.schemas.js'

export const agentSessionCompactionDefinitionSchema = z.strictObject({
  thresholdRatio: limitThresholdRatioSchema.exactOptional()
})

export const agentSessionCompactionSettingSchema = z.strictObject({
  threshold: limitThresholdSchema,
  instructions: z.string().nullable()
})

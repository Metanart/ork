import { z } from 'zod'

import {
  limitMaximumSchema,
  limitSettingMaximumSchema,
  limitUnitSchema
} from '../../../../shared/limits/limits.schemas.js'
import { pipelineStepStopEffectSchema } from '../stops/pipeline-step-stop-effects.schemas.js'

import { PIPELINE_STEP_LIMITS } from './pipeline-step-limits.js'

const pipelineStepLimitSchema = z.enum(PIPELINE_STEP_LIMITS)

export const pipelineStepLimitMaximumsDefinitionSchema = z.partialRecord(
  pipelineStepLimitSchema,
  limitMaximumSchema
)

export const pipelineStepLimitStopEffectsDefinitionSchema = z.partialRecord(
  pipelineStepLimitSchema,
  pipelineStepStopEffectSchema
)

export const pipelineStepLimitSettingsSchema = z.record(
  pipelineStepLimitSchema,
  z
    .strictObject({
      maximum: limitSettingMaximumSchema,
      unit: limitUnitSchema,
      stopEffect: pipelineStepStopEffectSchema
    })
    .nullable()
)

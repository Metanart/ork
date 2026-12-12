import { z } from 'zod'

import {
  limitMaximumSchema,
  limitSettingMaximumSchema,
  limitUnitSchema
} from '../../../../shared/limits/limits.schemas.js'
import { pipelineCycleStopEffectSchema } from '../stops/pipeline-cycle-stop-effects.schemas.js'

import { PIPELINE_CYCLE_LIMITS } from './pipeline-cycle-limits.js'

const pipelineCycleLimitSchema = z.enum(PIPELINE_CYCLE_LIMITS)

export const pipelineCycleLimitMaximumsDefinitionSchema = z.partialRecord(
  pipelineCycleLimitSchema,
  limitMaximumSchema
)

export const pipelineCycleLimitStopEffectsDefinitionSchema = z.partialRecord(
  pipelineCycleLimitSchema,
  pipelineCycleStopEffectSchema
)

export const pipelineCycleLimitSettingsSchema = z.record(
  pipelineCycleLimitSchema,
  z
    .strictObject({
      maximum: limitSettingMaximumSchema,
      unit: limitUnitSchema,
      stopEffect: pipelineCycleStopEffectSchema
    })
    .nullable()
)

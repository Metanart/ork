import { z } from 'zod'

import {
  limitMaximumSchema,
  limitSettingMaximumSchema,
  limitUnitSchema
} from '../../../../shared/limits/limits.schemas.js'
import { pipelineRoundStopEffectSchema } from '../stops/pipeline-round-stop-effects.schemas.js'

import { PIPELINE_ROUND_LIMITS } from './pipeline-round-limits.js'

const pipelineRoundLimitSchema = z.enum(PIPELINE_ROUND_LIMITS)

export const pipelineRoundLimitMaximumsDefinitionSchema = z.partialRecord(
  pipelineRoundLimitSchema,
  limitMaximumSchema
)

export const pipelineRoundLimitStopEffectsDefinitionSchema = z.partialRecord(
  pipelineRoundLimitSchema,
  pipelineRoundStopEffectSchema
)

export const pipelineRoundLimitSettingsSchema = z.record(
  pipelineRoundLimitSchema,
  z
    .strictObject({
      maximum: limitSettingMaximumSchema,
      unit: limitUnitSchema,
      stopEffect: pipelineRoundStopEffectSchema
    })
    .nullable()
)

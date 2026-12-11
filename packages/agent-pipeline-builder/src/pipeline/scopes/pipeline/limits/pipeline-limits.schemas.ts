import { z } from 'zod'

import { limitMaximumSchema } from '../../../../shared/limits/limits.schemas.js'
import { pipelineStopEffectSchema } from '../stops/pipeline-stop-effects.schemas.js'

import { PIPELINE_LIMITS } from './pipeline-limits.js'

const pipelineLimitSchema = z.enum(PIPELINE_LIMITS)

export const pipelineLimitMaximumsDefinitionSchema = z.partialRecord(
  pipelineLimitSchema,
  limitMaximumSchema
)

export const pipelineLimitStopEffectsDefinitionSchema = z.partialRecord(
  pipelineLimitSchema,
  pipelineStopEffectSchema
)

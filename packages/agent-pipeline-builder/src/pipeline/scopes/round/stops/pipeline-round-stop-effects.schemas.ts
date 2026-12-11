import { z } from 'zod'

import { pipelineStepStopEffectSchema } from '../../step/stops/pipeline-step-stop-effects.schemas.js'

export const pipelineRoundStopEffectSchema = z.enum([
  ...pipelineStepStopEffectSchema.options,
  'end-after-pipeline-step'
])

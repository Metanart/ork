import { z } from 'zod'

import { pipelineRoundStopEffectSchema } from '../../round/stops/pipeline-round-stop-effects.schemas.js'

export const pipelineCycleStopEffectSchema = z.enum([
  ...pipelineRoundStopEffectSchema.options,
  'end-after-round'
])

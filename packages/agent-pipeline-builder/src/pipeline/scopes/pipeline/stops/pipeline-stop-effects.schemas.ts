import { z } from 'zod'

import { pipelineCycleStopEffectSchema } from '../../cycle/stops/pipeline-cycle-stop-effects.schemas.js'

export const pipelineStopEffectSchema = z.enum([
  ...pipelineCycleStopEffectSchema.options,
  'end-after-cycle'
])

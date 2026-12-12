import { z } from 'zod'

import { pipelineRunSchema, pipelineSessionSchema } from '@/pipelines'

export const workedPipelineRunSchema = pipelineRunSchema.extend({
  workSessions: z.array(pipelineSessionSchema)
})

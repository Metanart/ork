import { pipelineRunSchema, pipelineSessionSchema } from '@/pipelines'

export const workedPipelineRunSchema = pipelineRunSchema.extend({
  workSession: pipelineSessionSchema
})

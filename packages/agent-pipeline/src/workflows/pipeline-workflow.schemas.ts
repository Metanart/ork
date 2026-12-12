import { z } from 'zod'

import {
  pipelineRunSchema,
  pipelineSessionSchema,
  pipelineWorkFolderInputSchema
} from '@/pipelines'

import type { TPipelineWorkflowInputShape } from './pipeline-workflow.types.js'

export const workedPipelineRunSchema = pipelineRunSchema.extend({
  workSessions: z.array(pipelineSessionSchema)
})

export function createPipelineWorkflowInputSchema(
  issueChoices: readonly string[]
): z.ZodObject<TPipelineWorkflowInputShape> {
  return z.object({ issue: z.enum(issueChoices), ...pipelineWorkFolderInputSchema.shape })
}

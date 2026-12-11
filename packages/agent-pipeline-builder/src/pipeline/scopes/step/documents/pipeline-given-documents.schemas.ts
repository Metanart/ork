import { z } from 'zod'

import { pipelineStepKindSchema } from '../kinds/pipeline-step-kinds.schemas.js'

export const pipelineCycleGivenDocumentDefinitionSchema = z.strictObject({
  cycleName: z.string(),
  stepKind: pipelineStepKindSchema
})

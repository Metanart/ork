import { z } from 'zod'

import { writtenDocumentKindSchema } from '../../../../document/kinds/document-kinds.schemas.js'
import { pipelineStepKindSchema } from '../kinds/pipeline-step-kinds.schemas.js'

export const pipelineCycleGivenDocumentDefinitionSchema = z.strictObject({
  cycleName: z.string(),
  stepKind: pipelineStepKindSchema
})

export const pipelineGivenDocumentSchema = z.discriminatedUnion('source', [
  z.strictObject({ source: z.literal('task'), description: z.string() }),
  z.strictObject({
    source: z.literal('cycle'),
    cycleName: z.string(),
    stepKind: pipelineStepKindSchema,
    documentKind: writtenDocumentKindSchema,
    description: z.string()
  }),
  z.strictObject({
    source: z.literal('round'),
    round: z.enum(['current', 'previous']),
    stepKind: pipelineStepKindSchema,
    documentKind: writtenDocumentKindSchema,
    description: z.string()
  }),
  z.strictObject({ source: z.literal('handover'), description: z.string() })
])

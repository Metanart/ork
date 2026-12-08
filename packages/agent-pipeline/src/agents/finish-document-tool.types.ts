import type { z } from 'zod'

import type {
  finishDocumentInputSchema,
  finishDocumentProblemSchema,
  finishDocumentResultSchema
} from './finish-document-tool.schemas.js'

export type TFinishDocumentInput = z.infer<typeof finishDocumentInputSchema>

export type TFinishDocumentProblem = z.infer<typeof finishDocumentProblemSchema>

export type TFinishDocumentResult = z.infer<typeof finishDocumentResultSchema>

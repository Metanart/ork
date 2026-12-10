import type { z } from 'zod'

import type {
  finishDocumentToolInputSchema,
  finishDocumentToolOutputSchema,
  submitVerdictToolInputSchema,
  submitVerdictToolOutputSchema
} from './agent-tool-contracts.schemas.js'

/** What the tool that finishes a document takes. The contract of the tool in the preset of an agent allows only the document kinds that this agent writes. */
export type TFinishDocumentToolInput = z.infer<typeof finishDocumentToolInputSchema>

export type TFinishDocumentToolOutput = z.infer<typeof finishDocumentToolOutputSchema>

export type TSubmitVerdictToolInput = z.infer<typeof submitVerdictToolInputSchema>

export type TSubmitVerdictToolOutput = z.infer<typeof submitVerdictToolOutputSchema>

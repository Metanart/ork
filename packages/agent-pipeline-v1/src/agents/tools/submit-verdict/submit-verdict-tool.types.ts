import type { z } from 'zod'

import type {
  submitVerdictInputSchema,
  submitVerdictProblemSchema,
  submitVerdictResultSchema
} from './submit-verdict-tool.schemas.js'

export type TSubmitVerdictInput = z.infer<typeof submitVerdictInputSchema>

export type TSubmitVerdictProblem = z.infer<typeof submitVerdictProblemSchema>

export type TSubmitVerdictResult = z.infer<typeof submitVerdictResultSchema>

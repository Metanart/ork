import { z } from 'zod'

import { SESSION_VERDICTS } from '@/workspaces'

const verdictSchema = z.enum(SESSION_VERDICTS)

export const submitVerdictInputSchema = z.object({
  verdict: verdictSchema.describe(
    'Your verdict on the work: "approve" when the findings hold none, "request-changes" when they hold any finding.'
  )
})

export const submitVerdictProblemSchema = z.discriminatedUnion('code', [
  z.object({ code: z.literal('FINDINGS_NOT_FINISHED'), path: z.string() }),
  z.object({ code: z.literal('VERDICT_ALREADY_SUBMITTED'), submittedVerdict: verdictSchema }),
  z.object({ code: z.literal('APPROVE_WITH_FINDINGS'), path: z.string() }),
  z.object({ code: z.literal('REQUEST_CHANGES_WITHOUT_FINDINGS'), path: z.string() })
])

export const submitVerdictResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('submitted'), verdict: verdictSchema }),
  z.object({
    status: z.literal('not-submitted'),
    verdict: verdictSchema,
    problems: z.array(submitVerdictProblemSchema)
  })
])

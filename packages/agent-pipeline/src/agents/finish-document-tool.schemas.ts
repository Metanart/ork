import { z } from 'zod'

export const finishDocumentInputSchema = z.object({
  path: z.string().describe('The path of the document to finish, such as /session/report.md.')
})

export const finishDocumentProblemSchema = z.discriminatedUnion('code', [
  z.object({ code: z.literal('UNKNOWN_DOCUMENT'), documentPaths: z.array(z.string()) }),
  z.object({ code: z.literal('DOCUMENT_ALREADY_FINISHED') }),
  z.object({ code: z.literal('DOCUMENT_MISSING') }),
  z.object({ code: z.literal('DOCUMENT_EMPTY') }),
  z.object({ code: z.literal('SECTION_MISSING'), heading: z.string() }),
  z.object({ code: z.literal('SECTION_EMPTY'), heading: z.string() }),
  z.object({
    code: z.literal('DOCUMENT_TOO_LONG'),
    characterCount: z.number(),
    maxCharacterCount: z.number()
  }),
  z.object({ code: z.literal('NOT_COVERED_SECTION_PRESENT') })
])

export const finishDocumentResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('finished'), path: z.string() }),
  z.object({
    status: z.literal('not-finished'),
    path: z.string(),
    problems: z.array(finishDocumentProblemSchema)
  })
])

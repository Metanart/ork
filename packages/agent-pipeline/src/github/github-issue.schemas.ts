import { z } from 'zod'

export const githubIssueResponseSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  body: z.string().nullable(),
  html_url: z.string(),
  labels: z.array(z.union([z.string(), z.object({ name: z.string() })])),
  pull_request: z.unknown().optional()
})

export const githubIssueListResponseSchema = z.array(githubIssueResponseSchema)

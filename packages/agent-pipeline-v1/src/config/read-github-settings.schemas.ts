import { z } from 'zod'

const GITHUB_REPOSITORY_PATTERN = /^[\w.-]+\/[\w.-]+$/

export const githubEnvironmentSchema = z.object({
  GITHUB_REPOSITORY: z.string().regex(GITHUB_REPOSITORY_PATTERN),
  GITHUB_TOKEN: z.string().min(1)
})

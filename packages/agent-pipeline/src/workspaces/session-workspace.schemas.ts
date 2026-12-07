import { z } from 'zod'

export const sessionDirectoriesSchema = z.object({
  taskFileDirectory: z.string(),
  sessionDirectory: z.string(),
  workDirectory: z.string(),
  sessionsDirectory: z.string().optional(),
  reportDirectory: z.string().optional()
})

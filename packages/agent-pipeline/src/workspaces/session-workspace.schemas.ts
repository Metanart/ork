import { z } from 'zod'

export const sessionDirectoriesSchema = z.object({
  taskDirectory: z.string(),
  sessionDirectory: z.string(),
  workDirectory: z.string()
})

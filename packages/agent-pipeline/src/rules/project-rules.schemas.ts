import { z } from 'zod'

export const ruleFrontMatterSchema = z.object({
  paths: z.array(z.string().min(1)).optional()
})

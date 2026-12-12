import { z } from 'zod'

export const agentSpecializationSchema = z.enum([
  'ui',
  'frontend',
  'backend',
  'database',
  'infrastructure'
])

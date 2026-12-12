import { z } from 'zod'

export const agentCapabilitySchema = z.enum(['read-files', 'write-files', 'run-commands'])

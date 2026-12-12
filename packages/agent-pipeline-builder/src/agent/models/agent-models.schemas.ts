import { z } from 'zod'

export const agentModelEffortSchema = z.enum(['low', 'medium', 'high'])

export const agentModelTierSchema = z.enum(['strong', 'balanced', 'fast'])

export const agentModelNameSchema = z.string().min(1)

export const agentModelNameByTierSchema = z.partialRecord(
  agentModelTierSchema,
  agentModelNameSchema
)

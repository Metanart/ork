import { isAbsolute } from 'node:path'
import { z } from 'zod'

import { AGENT_SESSION_END_REASONS, AGENT_VERDICTS } from '@/agents'

import { NOT_FINISHED_ROUND_OUTCOME } from './round-outcomes.js'
import { ROUND_ROLES } from './round-roles.js'

const countSchema = z.number().int().nonnegative()

const workDirectorySchema = z
  .string()
  .refine((workDirectory) => isAbsolute(workDirectory), 'The work folder is not an absolute path')

const branchSchema = z.string().min(1)

export const roundTaskSchema = z.object({
  taskId: z.string(),
  task: z.string().min(1),
  workDirectory: workDirectorySchema.optional()
})

export const taskRoundsInputSchema = roundTaskSchema.extend({
  baseRef: z.string().min(1).optional()
})

export const finishedDocumentSchema = z.object({
  kind: z.string().min(1),
  path: z.string().min(1)
})

export const roundSessionSchema = z.object({
  role: z.enum(ROUND_ROLES),
  sessionPath: z.string().min(1),
  endReason: z.enum(AGENT_SESSION_END_REASONS),
  finishedDocuments: z.array(finishedDocumentSchema),
  verdict: z.enum(AGENT_VERDICTS).nullable(),
  agentStepCount: countSchema,
  inputTokenCount: countSchema,
  outputTokenCount: countSchema,
  cachedInputTokenCount: countSchema,
  totalTokenCount: countSchema
})

export const roundOutcomeSchema = z.union([
  z.enum(AGENT_VERDICTS),
  z.literal(NOT_FINISHED_ROUND_OUTCOME)
])

export const roundSchema = z.object({
  outcome: roundOutcomeSchema,
  sessions: z.array(roundSessionSchema)
})

export const taskRoundsSchema = roundTaskSchema.extend({
  workDirectory: workDirectorySchema,
  branch: branchSchema.optional(),
  taskDirectory: z.string().min(1),
  designPath: z.string().min(1).optional(),
  rounds: z.array(roundSchema)
})

export const taskRoundsResultSchema = z.object({
  outcome: roundOutcomeSchema,
  taskDirectory: z.string().min(1),
  workDirectory: workDirectorySchema,
  branch: branchSchema.optional(),
  rounds: z.array(roundSchema)
})

export const designThenDevelopResultSchema = taskRoundsResultSchema.omit({ rounds: true }).extend({
  designRounds: z.array(roundSchema),
  developRounds: z.array(roundSchema)
})

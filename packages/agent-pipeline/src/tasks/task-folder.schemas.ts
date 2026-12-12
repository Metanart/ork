import { z } from 'zod'

const KEBAB_CASE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const taskIdSchema = z.string().regex(KEBAB_CASE_SLUG)

export const agentIdSchema = z.string().regex(KEBAB_CASE_SLUG)

const sessionLabelsSchema = z.record(z.string(), z.union([z.string(), z.number()]))

const contractFileSchema = z.object({
  kind: z.string().min(1),
  path: z.string().min(1)
})

const tokenCountSchema = z.number().int().nonnegative()

export const sessionUsageSchema = z.object({
  inputTokens: tokenCountSchema,
  outputTokens: tokenCountSchema,
  cachedInputTokens: tokenCountSchema,
  totalTokens: tokenCountSchema
})

export const sessionStartedRecordSchema = z.object({
  type: z.literal('session-started'),
  number: z.number().int().positive(),
  startedAt: z.iso.datetime(),
  runId: z.string().min(1),
  workflowId: z.string().min(1),
  agentId: agentIdSchema,
  role: z.string().min(1),
  sessionPath: z.string().min(1),
  labels: sessionLabelsSchema
})

export const sessionFinishedRecordSchema = z.object({
  type: z.literal('session-finished'),
  number: z.number().int().positive(),
  finishedAt: z.iso.datetime(),
  status: z.string().min(1),
  contractFiles: z.array(contractFileSchema),
  usage: sessionUsageSchema.optional()
})

const worktreeOpenedFieldsSchema = z.object({
  type: z.literal('worktree-opened'),
  openedAt: z.iso.datetime(),
  worktreeDirectory: z.string().min(1),
  branch: z.string().min(1)
})

export const createdWorktreeRecordSchema = worktreeOpenedFieldsSchema.extend({
  baseRef: z.string().min(1),
  baseCommit: z.string().min(1),
  isCreated: z.literal(true)
})

export const existingWorktreeRecordSchema = worktreeOpenedFieldsSchema.extend({
  isCreated: z.literal(false)
})

export const worktreeOpenedRecordSchema = z.discriminatedUnion('isCreated', [
  createdWorktreeRecordSchema,
  existingWorktreeRecordSchema
])

export const taskJournalRecordSchema = z.discriminatedUnion('type', [
  sessionStartedRecordSchema,
  sessionFinishedRecordSchema,
  worktreeOpenedRecordSchema
])

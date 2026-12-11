import { isAbsolute } from 'node:path'
import { z } from 'zod'

import type { TPipelineStepKind } from '@metanart/agent-pipeline-builder'

import { AGENT_SESSION_END_REASONS, AGENT_VERDICTS } from '@/agents'

import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'

const PIPELINE_STEP_KINDS = {
  work: 'work',
  review: 'review'
} as const satisfies { readonly [GStepKind in TPipelineStepKind]: GStepKind }

const countSchema = z.number().int().nonnegative()

const workDirectorySchema = z
  .string()
  .refine((workDirectory) => isAbsolute(workDirectory), 'The work folder is not an absolute path')

export const finishedDocumentSchema = z.object({
  kind: z.string().min(1),
  path: z.string().min(1)
})

export const pipelineSessionSchema = z.object({
  stepKind: z.enum(PIPELINE_STEP_KINDS),
  agentPresetName: z.string().min(1),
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

export const pipelineRoundOutcomeSchema = z.union([
  z.enum(AGENT_VERDICTS),
  z.literal(NOT_FINISHED_ROUND_OUTCOME)
])

export const pipelineRoundSchema = z.object({
  outcome: pipelineRoundOutcomeSchema,
  sessions: z.array(pipelineSessionSchema)
})

export const pipelineCycleRunSchema = z.object({
  name: z.string().min(1),
  rounds: z.array(pipelineRoundSchema)
})

export const pipelineRunSchema = z.object({
  taskId: z.string(),
  task: z.string().min(1),
  workDirectory: workDirectorySchema,
  branch: z.string().min(1).optional(),
  taskDirectory: z.string().min(1),
  cycles: z.array(pipelineCycleRunSchema)
})

export const pipelineRunInputSchema = pipelineRunSchema.pick({ taskId: true, task: true }).extend({
  workDirectory: workDirectorySchema.optional(),
  baseRef: z.string().min(1).optional()
})

export const pipelineRunResultSchema = pipelineRunSchema
  .pick({ workDirectory: true, branch: true, taskDirectory: true, cycles: true })
  .extend({ outcome: pipelineRoundOutcomeSchema })

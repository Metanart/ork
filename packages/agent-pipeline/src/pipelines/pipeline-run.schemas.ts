import { isAbsolute } from 'node:path'
import { z } from 'zod'

import type { TPipelineStepKind } from '@metanart/agent-pipeline-builder'

import { AGENT_SESSION_END_REASONS, AGENT_VERDICTS } from '@/agents'

import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import {
  AGENT_SESSION_LIMIT_BY_END_REASON,
  CYCLE_STOP_LIMITS,
  PIPELINE_STEP_STOP_LIMITS,
  PIPELINE_STOP_LIMITS
} from './pipeline-run-ends.js'

const PIPELINE_STEP_KINDS = {
  work: 'work',
  review: 'review'
} as const satisfies { readonly [GStepKind in TPipelineStepKind]: GStepKind }

const countSchema = z.number().int().nonnegative()

const cycleNameSchema = z.string().min(1)

const pipelineStepKindSchema = z.enum(PIPELINE_STEP_KINDS)

const workDirectorySchema = z
  .string()
  .refine((workDirectory) => isAbsolute(workDirectory), 'The work folder is not an absolute path')

export const finishedDocumentSchema = z.object({
  kind: z.string().min(1),
  path: z.string().min(1)
})

export const pipelineSessionSchema = z.object({
  stepKind: pipelineStepKindSchema,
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
  name: cycleNameSchema,
  rounds: z.array(pipelineRoundSchema)
})

const pipelineScopeStopSchema = z.object({
  scope: z.literal('pipeline'),
  limit: z.enum(PIPELINE_STOP_LIMITS)
})

const pipelineStepStopSchema = z.object({
  scope: z.literal('pipeline-step'),
  cycleName: cycleNameSchema,
  stepKind: pipelineStepKindSchema,
  limit: z.enum(PIPELINE_STEP_STOP_LIMITS)
})

export const pipelineStopSchema = z.discriminatedUnion('scope', [
  pipelineScopeStopSchema,
  pipelineStepStopSchema
])

export const pipelineRunSchema = z.object({
  taskId: z.string(),
  task: z.string().min(1),
  workDirectory: workDirectorySchema,
  branch: z.string().min(1).optional(),
  taskDirectory: z.string().min(1),
  startedAt: z.iso.datetime(),
  cycles: z.array(pipelineCycleRunSchema),
  stop: pipelineStopSchema.optional()
})

export const pipelineRunInputSchema = pipelineRunSchema.pick({ taskId: true, task: true }).extend({
  workDirectory: workDirectorySchema.optional(),
  baseRef: z.string().min(1).optional()
})

export const pipelineRunEndSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('finish') }),
  z.discriminatedUnion('scope', [
    pipelineScopeStopSchema.extend({ type: z.literal('stop') }),
    pipelineStepStopSchema.extend({ type: z.literal('stop') }),
    z.object({
      type: z.literal('stop'),
      scope: z.literal('cycle'),
      cycleName: cycleNameSchema,
      limit: z.enum(CYCLE_STOP_LIMITS)
    }),
    z.object({
      type: z.literal('stop'),
      scope: z.literal('agent-session'),
      cycleName: cycleNameSchema,
      stepKind: pipelineStepKindSchema,
      limit: z.enum(Object.values(AGENT_SESSION_LIMIT_BY_END_REASON))
    })
  ]),
  z.discriminatedUnion('scope', [
    z.object({ type: z.literal('incomplete-end'), scope: z.literal('pipeline') }),
    z.object({
      type: z.literal('incomplete-end'),
      scope: z.literal('agent-session'),
      cycleName: cycleNameSchema,
      stepKind: pipelineStepKindSchema
    })
  ])
])

export const pipelineRunResultSchema = pipelineRunSchema
  .pick({ workDirectory: true, branch: true, taskDirectory: true, cycles: true })
  .extend({ outcome: pipelineRoundOutcomeSchema, end: pipelineRunEndSchema })

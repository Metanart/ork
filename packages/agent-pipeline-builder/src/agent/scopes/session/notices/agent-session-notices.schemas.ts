import { z } from 'zod'

import {
  limitThresholdRatioSchema,
  limitThresholdSchema
} from '../../../../shared/limits/limits.schemas.js'
import { agentSessionStepLimitWithWarningSchema } from '../../step/limits/agent-step-limits.schemas.js'
import { agentSessionLimitSchema } from '../limits/agent-session-limits.schemas.js'

export const agentSessionWarnBeforeStopNoticeDefinitionSchema = z.strictObject({
  thresholdRatio: limitThresholdRatioSchema.exactOptional()
})

export const agentSessionUpdateCheckpointNoticeDefinitionSchema = z.strictObject({
  intervalByLimit: z.partialRecord(agentSessionLimitSchema, z.int().positive())
})

export const agentSessionWriteHandoverNoticeDefinitionSchema = z.strictObject({
  reservedAgentStepCount: z.int().positive().exactOptional()
})

export const agentSessionNoticeDefinitionsSchema = z.strictObject({
  'warn-before-stop': agentSessionWarnBeforeStopNoticeDefinitionSchema.nullable().exactOptional(),
  'update-checkpoint': agentSessionUpdateCheckpointNoticeDefinitionSchema
    .nullable()
    .exactOptional(),
  'write-handover': agentSessionWriteHandoverNoticeDefinitionSchema.nullable().exactOptional()
})

export const agentSessionNoticeInstructionsDefinitionSchema = z.partialRecord(
  z.enum(['update-checkpoint', 'write-handover']),
  z.string().nullable()
)

export const agentSessionNoticeTriggerSchema = z.enum(['threshold', 'interval', 'stop'])

export const agentSessionWarnBeforeStopNoticeSettingSchema = z.strictObject({
  trigger: agentSessionNoticeTriggerSchema,
  thresholdBySessionLimit: z.record(agentSessionLimitSchema, limitThresholdSchema.nullable()),
  thresholdByStepLimit: z.record(
    agentSessionStepLimitWithWarningSchema,
    limitThresholdSchema.nullable()
  ),
  instructionsBySessionLimit: z.record(agentSessionLimitSchema, z.string().nullable()),
  instructionsByStepLimit: z.record(agentSessionStepLimitWithWarningSchema, z.string().nullable())
})

export const agentSessionUpdateCheckpointNoticeSettingSchema = z.strictObject({
  trigger: agentSessionNoticeTriggerSchema,
  intervalByLimit: z.record(agentSessionLimitSchema, z.int().positive().nullable()),
  instructions: z.string().nullable()
})

export const agentSessionWriteHandoverNoticeSettingSchema = z.strictObject({
  trigger: agentSessionNoticeTriggerSchema,
  reservedAgentStepCount: z.int().positive(),
  instructions: z.string().nullable()
})

export const agentSessionNoticeSettingsSchema = z.strictObject({
  'warn-before-stop': agentSessionWarnBeforeStopNoticeSettingSchema.nullable(),
  'update-checkpoint': agentSessionUpdateCheckpointNoticeSettingSchema.nullable(),
  'write-handover': agentSessionWriteHandoverNoticeSettingSchema.nullable()
})

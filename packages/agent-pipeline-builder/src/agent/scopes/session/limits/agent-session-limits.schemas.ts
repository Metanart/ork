import { z } from 'zod'

import {
  limitMaximumSchema,
  limitSettingMaximumSchema,
  limitUnitSchema
} from '../../../../shared/limits/limits.schemas.js'
import { buildRecordFromKeys } from '../../../../shared/records/build-record-from-keys.js'
import { agentSessionStopEffectSchema } from '../stops/agent-session-stop-effects.schemas.js'

import { AGENT_SESSION_LIMITS } from './agent-session-limits.js'

export const agentSessionLimitSchema = z.enum(AGENT_SESSION_LIMITS)

export const agentSessionSubagentDepthMaximumSchema = z.int().nonnegative().nullable()

export const agentSessionLimitMaximumsDefinitionSchema = z.strictObject({
  ...buildRecordFromKeys(AGENT_SESSION_LIMITS, () => limitMaximumSchema.exactOptional()),
  'subagent-depth': agentSessionSubagentDepthMaximumSchema.exactOptional()
})

export const agentSessionLimitStopEffectsDefinitionSchema = z.partialRecord(
  agentSessionLimitSchema,
  agentSessionStopEffectSchema
)

export const agentSessionLimitInstructionsDefinitionSchema = z.partialRecord(
  agentSessionLimitSchema,
  z.string().nullable()
)

export const agentSessionLimitSettingSchema = z.strictObject({
  maximum: limitSettingMaximumSchema,
  unit: limitUnitSchema,
  stopEffect: agentSessionStopEffectSchema
})

export const agentSessionLimitSettingsSchema = z.record(
  agentSessionLimitSchema,
  agentSessionLimitSettingSchema.nullable()
)

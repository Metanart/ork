import { z } from 'zod'

import {
  limitMaximumSchema,
  limitSettingMaximumSchema,
  limitUnitSchema
} from '../../../../shared/limits/limits.schemas.js'
import { agentToolCallStopEffectSchema } from '../stops/agent-tool-call-stop-effects.schemas.js'

import { AGENT_TOOL_CALL_LIMITS } from './agent-tool-call-limits.js'

export const agentToolCallLimitSchema = z.enum(AGENT_TOOL_CALL_LIMITS)

export const agentToolCallLimitMaximumsDefinitionSchema = z.partialRecord(
  agentToolCallLimitSchema,
  limitMaximumSchema
)

export const agentToolCallLimitStopEffectsDefinitionSchema = z.partialRecord(
  agentToolCallLimitSchema,
  agentToolCallStopEffectSchema
)

export const agentToolCallLimitInstructionsDefinitionSchema = z.partialRecord(
  agentToolCallLimitSchema,
  z.string().nullable()
)

export const agentToolCallLimitSettingSchema = z.strictObject({
  maximum: limitSettingMaximumSchema,
  unit: limitUnitSchema,
  stopEffect: agentToolCallStopEffectSchema
})

export const agentToolCallLimitSettingsSchema = z.record(
  agentToolCallLimitSchema,
  agentToolCallLimitSettingSchema.nullable()
)

import { z } from 'zod'

import {
  limitMaximumSchema,
  limitSettingMaximumSchema,
  limitUnitSchema
} from '../../../../shared/limits/limits.schemas.js'
import { agentSessionStepStopEffectSchema } from '../stops/agent-step-stop-effects.schemas.js'

import { AGENT_SESSION_STEP_LIMITS } from './agent-step-limits.js'
import { AGENT_SESSION_STEP_LIMITS_WITH_WARNING } from './agent-step-limits-with-warning.js'

export const agentSessionStepLimitSchema = z.enum(AGENT_SESSION_STEP_LIMITS)

export const agentSessionStepLimitMaximumsDefinitionSchema = z.partialRecord(
  agentSessionStepLimitSchema,
  limitMaximumSchema
)

export const agentSessionStepLimitStopEffectsDefinitionSchema = z.partialRecord(
  agentSessionStepLimitSchema,
  agentSessionStepStopEffectSchema
)

export const agentSessionStepLimitInstructionsDefinitionSchema = z.partialRecord(
  agentSessionStepLimitSchema,
  z.string().nullable()
)

export const agentSessionStepLimitWithWarningSchema = z.enum(AGENT_SESSION_STEP_LIMITS_WITH_WARNING)

export const agentSessionStepLimitWarningInstructionsDefinitionSchema = z.partialRecord(
  agentSessionStepLimitWithWarningSchema,
  z.string().nullable()
)

export const agentSessionStepLimitSettingSchema = z.strictObject({
  maximum: limitSettingMaximumSchema,
  unit: limitUnitSchema,
  stopEffect: agentSessionStepStopEffectSchema
})

export const agentSessionStepLimitSettingsSchema = z.record(
  agentSessionStepLimitSchema,
  agentSessionStepLimitSettingSchema.nullable()
)

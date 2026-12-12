import { z } from 'zod'

import { writtenDocumentKindSchema } from '../../document/kinds/document-kinds.schemas.js'
import { documentKindFormDefinitionByKindSchema } from '../../document/presets/document-kind-presets.schemas.js'
import { agentCapabilitySchema } from '../capabilities/agent-capabilities.schemas.js'
import {
  agentModelEffortSchema,
  agentModelNameByTierSchema,
  agentModelNameSchema,
  agentModelTierSchema
} from '../models/agent-models.schemas.js'
import { agentRoleSchema } from '../roles/agent-roles.schemas.js'
import {
  agentSessionCompactionDefinitionSchema,
  agentSessionCompactionSettingSchema
} from '../scopes/session/compaction/agent-session-compaction.schemas.js'
import {
  agentSessionLimitInstructionsDefinitionSchema,
  agentSessionLimitMaximumsDefinitionSchema,
  agentSessionLimitSettingsSchema,
  agentSessionLimitStopEffectsDefinitionSchema
} from '../scopes/session/limits/agent-session-limits.schemas.js'
import {
  agentSessionNoticeDefinitionsSchema,
  agentSessionNoticeInstructionsDefinitionSchema,
  agentSessionNoticeSettingsSchema
} from '../scopes/session/notices/agent-session-notices.schemas.js'
import { agentSessionStopEffectSchema } from '../scopes/session/stops/agent-session-stop-effects.schemas.js'
import {
  agentSessionStepLimitInstructionsDefinitionSchema,
  agentSessionStepLimitMaximumsDefinitionSchema,
  agentSessionStepLimitSettingsSchema,
  agentSessionStepLimitStopEffectsDefinitionSchema,
  agentSessionStepLimitWarningInstructionsDefinitionSchema
} from '../scopes/step/limits/agent-step-limits.schemas.js'
import {
  agentToolCallLimitInstructionsDefinitionSchema,
  agentToolCallLimitMaximumsDefinitionSchema,
  agentToolCallLimitSettingsSchema,
  agentToolCallLimitStopEffectsDefinitionSchema
} from '../scopes/tool-call/limits/agent-tool-call-limits.schemas.js'
import { agentSpecializationSchema } from '../specializations/agent-specializations.schemas.js'
import { agentToolPresetSchema, agentToolSchema } from '../tools/agent-tools.schemas.js'

export const agentModelPresetDefinitionSchema = z.strictObject({
  name: agentModelNameSchema.exactOptional(),
  tier: agentModelTierSchema.nullable().exactOptional(),
  fallbackNames: z.array(agentModelNameSchema).readonly().exactOptional(),
  effort: agentModelEffortSchema.nullable().exactOptional(),
  temperature: z.number().min(0).exactOptional()
})

export const agentSessionPresetDefinitionSchema = z.strictObject({
  limits: agentSessionLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: agentSessionLimitStopEffectsDefinitionSchema.exactOptional(),
  notices: agentSessionNoticeDefinitionsSchema.exactOptional(),
  compaction: agentSessionCompactionDefinitionSchema.nullable().exactOptional()
})

export const agentStepPresetDefinitionSchema = z.strictObject({
  limits: agentSessionStepLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: agentSessionStepLimitStopEffectsDefinitionSchema.exactOptional()
})

export const agentToolCallPresetDefinitionSchema = z.strictObject({
  limits: agentToolCallLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: agentToolCallLimitStopEffectsDefinitionSchema.exactOptional()
})

export const agentPresetDefinitionSchema = z.strictObject({
  role: agentRoleSchema,
  specialization: agentSpecializationSchema.exactOptional(),
  model: agentModelPresetDefinitionSchema.exactOptional(),
  tools: z.array(agentToolSchema).readonly().exactOptional(),
  capabilities: z.array(agentCapabilitySchema).readonly().exactOptional(),
  writtenDocumentKinds: z.array(writtenDocumentKindSchema).readonly().exactOptional(),
  session: agentSessionPresetDefinitionSchema.exactOptional(),
  step: agentStepPresetDefinitionSchema.exactOptional(),
  toolCall: agentToolCallPresetDefinitionSchema.exactOptional()
})

export const agentPresetBuildOptionsSchema = z.strictObject({
  modelNameByTier: agentModelNameByTierSchema.exactOptional(),
  roleInstructions: z.partialRecord(agentRoleSchema, z.string()).exactOptional(),
  specializationInstructions: z
    .partialRecord(agentSpecializationSchema, z.string())
    .exactOptional(),
  documentKindForms: documentKindFormDefinitionByKindSchema.exactOptional(),
  toolDescriptions: z.partialRecord(agentToolSchema, z.string()).exactOptional(),
  sessionLimitInstructions: agentSessionLimitInstructionsDefinitionSchema.exactOptional(),
  stepLimitInstructions: agentSessionStepLimitInstructionsDefinitionSchema.exactOptional(),
  toolCallLimitInstructions: agentToolCallLimitInstructionsDefinitionSchema.exactOptional(),
  sessionStopEffectInstructions: z
    .partialRecord(agentSessionStopEffectSchema, z.string().nullable())
    .exactOptional(),
  sessionNoticeInstructions: agentSessionNoticeInstructionsDefinitionSchema.exactOptional(),
  sessionStopAnnouncementInstructions: z.string().nullable().exactOptional(),
  writtenDocumentInstructions: z.string().nullable().exactOptional(),
  capabilityInstructions: z.partialRecord(agentCapabilitySchema, z.string()).exactOptional(),
  sessionCompactionInstructions: z.string().nullable().exactOptional(),
  stepLimitWarningInstructions:
    agentSessionStepLimitWarningInstructionsDefinitionSchema.exactOptional()
})

export const agentModelPresetSchema = z.strictObject({
  name: agentModelNameSchema.nullable(),
  tier: agentModelTierSchema.nullable(),
  fallbackNames: z.array(agentModelNameSchema).readonly(),
  effort: agentModelEffortSchema.nullable(),
  temperature: z.number().min(0).nullable()
})

export const agentSessionPresetSchema = z.strictObject({
  limits: agentSessionLimitSettingsSchema,
  notices: agentSessionNoticeSettingsSchema,
  compaction: agentSessionCompactionSettingSchema.nullable()
})

export const agentStepPresetSchema = z.strictObject({
  limits: agentSessionStepLimitSettingsSchema
})

export const agentToolCallPresetSchema = z.strictObject({
  limits: agentToolCallLimitSettingsSchema
})

export const agentPresetSchema = z.strictObject({
  role: agentRoleSchema,
  specialization: agentSpecializationSchema.nullable(),
  model: agentModelPresetSchema,
  tools: z.array(agentToolPresetSchema).readonly(),
  capabilities: z.array(agentCapabilitySchema).readonly(),
  writtenDocumentKinds: z.array(writtenDocumentKindSchema).readonly(),
  session: agentSessionPresetSchema,
  step: agentStepPresetSchema,
  toolCall: agentToolCallPresetSchema,
  workFolderInstructions: z.string().nullable(),
  instructions: z.string()
})

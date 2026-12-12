import { z } from 'zod'

import { AGENT_VERDICTS } from '../../agent/verdicts/agent-verdicts.js'
import { writtenDocumentKindSchema } from '../../document/kinds/document-kinds.schemas.js'
import {
  commonStopHandlerSettingsDefinitionSchema,
  commonStopHandlerSettingsSchema
} from '../../shared/stops/stop-handlers.schemas.js'
import {
  pipelineCycleLimitMaximumsDefinitionSchema,
  pipelineCycleLimitSettingsSchema,
  pipelineCycleLimitStopEffectsDefinitionSchema
} from '../scopes/cycle/limits/pipeline-cycle-limits.schemas.js'
import {
  pipelineLimitMaximumsDefinitionSchema,
  pipelineLimitSettingsSchema,
  pipelineLimitStopEffectsDefinitionSchema
} from '../scopes/pipeline/limits/pipeline-limits.schemas.js'
import {
  pipelineRoundLimitMaximumsDefinitionSchema,
  pipelineRoundLimitSettingsSchema,
  pipelineRoundLimitStopEffectsDefinitionSchema
} from '../scopes/round/limits/pipeline-round-limits.schemas.js'
import {
  pipelineCycleGivenDocumentDefinitionSchema,
  pipelineGivenDocumentSchema
} from '../scopes/step/documents/pipeline-given-documents.schemas.js'
import {
  pipelineStepLimitMaximumsDefinitionSchema,
  pipelineStepLimitSettingsSchema,
  pipelineStepLimitStopEffectsDefinitionSchema
} from '../scopes/step/limits/pipeline-step-limits.schemas.js'
import {
  pipelineStepStopHandlerSettingsDefinitionSchema,
  pipelineStepStopHandlerSettingsSchema
} from '../scopes/step/stops/pipeline-step-stop-handlers.schemas.js'

const pipelineStepSessionTaskDefinitionSchema = z.strictObject({
  firstRound: z.string().min(1).exactOptional(),
  laterRound: z.string().min(1).exactOptional()
})

const pipelineStepPresetDefinitionSchema = z.strictObject({
  agentPresetName: z.string(),
  sessionTask: pipelineStepSessionTaskDefinitionSchema.exactOptional(),
  limits: pipelineStepLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineStepLimitStopEffectsDefinitionSchema.exactOptional(),
  stopHandlers: pipelineStepStopHandlerSettingsDefinitionSchema.exactOptional()
})

const pipelineWorkStepPresetDefinitionSchema = pipelineStepPresetDefinitionSchema.extend({
  resultDocumentKind: writtenDocumentKindSchema
})

const pipelineRoundPresetDefinitionSchema = z.strictObject({
  limits: pipelineRoundLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineRoundLimitStopEffectsDefinitionSchema.exactOptional(),
  stopHandlers: commonStopHandlerSettingsDefinitionSchema.exactOptional(),
  steps: z.strictObject({
    work: pipelineWorkStepPresetDefinitionSchema,
    review: pipelineStepPresetDefinitionSchema
  })
})

const pipelineCyclePresetDefinitionSchema = z.strictObject({
  name: z.string(),
  givenDocuments: z.array(pipelineCycleGivenDocumentDefinitionSchema).readonly().exactOptional(),
  limits: pipelineCycleLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineCycleLimitStopEffectsDefinitionSchema.exactOptional(),
  stopHandlers: commonStopHandlerSettingsDefinitionSchema.exactOptional(),
  round: pipelineRoundPresetDefinitionSchema
})

export const pipelinePresetDefinitionSchema = z.strictObject({
  limits: pipelineLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineLimitStopEffectsDefinitionSchema.exactOptional(),
  stopHandlers: commonStopHandlerSettingsDefinitionSchema.exactOptional(),
  cycles: z.array(pipelineCyclePresetDefinitionSchema).min(1).readonly()
})

const pipelineStepPresetSchema = z.strictObject({
  agentPresetName: z.string(),
  resultDocumentKind: writtenDocumentKindSchema,
  isVerdictRequired: z.boolean(),
  sessionTask: z.strictObject({ firstRound: z.string(), laterRound: z.string() }),
  givenDocumentInstructions: z.string(),
  givenDocuments: z.array(pipelineGivenDocumentSchema).readonly(),
  limitInstructions: z.array(z.string()).readonly(),
  limits: pipelineStepLimitSettingsSchema,
  stopHandlers: pipelineStepStopHandlerSettingsSchema
})

const pipelineRoundPresetSchema = z.strictObject({
  limits: pipelineRoundLimitSettingsSchema,
  stopHandlers: commonStopHandlerSettingsSchema,
  steps: z.strictObject({ work: pipelineStepPresetSchema, review: pipelineStepPresetSchema })
})

const pipelineCyclePresetSchema = z.strictObject({
  name: z.string(),
  limits: pipelineCycleLimitSettingsSchema,
  nextRoundVerdicts: z.array(z.enum(AGENT_VERDICTS)).readonly(),
  stopHandlers: commonStopHandlerSettingsSchema,
  round: pipelineRoundPresetSchema
})

export const pipelinePresetSchema = z.strictObject({
  limits: pipelineLimitSettingsSchema,
  stopHandlers: commonStopHandlerSettingsSchema,
  cycles: z.array(pipelineCyclePresetSchema).min(1).readonly()
})

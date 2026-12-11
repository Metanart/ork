import { z } from 'zod'

import { writtenDocumentKindSchema } from '../../document/kinds/document-kinds.schemas.js'
import {
  pipelineCycleLimitMaximumsDefinitionSchema,
  pipelineCycleLimitStopEffectsDefinitionSchema
} from '../scopes/cycle/limits/pipeline-cycle-limits.schemas.js'
import {
  pipelineLimitMaximumsDefinitionSchema,
  pipelineLimitStopEffectsDefinitionSchema
} from '../scopes/pipeline/limits/pipeline-limits.schemas.js'
import {
  pipelineRoundLimitMaximumsDefinitionSchema,
  pipelineRoundLimitStopEffectsDefinitionSchema
} from '../scopes/round/limits/pipeline-round-limits.schemas.js'
import { pipelineCycleGivenDocumentDefinitionSchema } from '../scopes/step/documents/pipeline-given-documents.schemas.js'
import {
  pipelineStepLimitMaximumsDefinitionSchema,
  pipelineStepLimitStopEffectsDefinitionSchema
} from '../scopes/step/limits/pipeline-step-limits.schemas.js'

const pipelineStepSessionTaskDefinitionSchema = z.strictObject({
  firstRound: z.string().min(1).exactOptional(),
  laterRound: z.string().min(1).exactOptional()
})

const pipelineStepPresetDefinitionSchema = z.strictObject({
  agentPresetName: z.string(),
  sessionTask: pipelineStepSessionTaskDefinitionSchema.exactOptional(),
  limits: pipelineStepLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineStepLimitStopEffectsDefinitionSchema.exactOptional()
})

const pipelineWorkStepPresetDefinitionSchema = pipelineStepPresetDefinitionSchema.extend({
  resultDocumentKind: writtenDocumentKindSchema
})

const pipelineRoundPresetDefinitionSchema = z.strictObject({
  limits: pipelineRoundLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineRoundLimitStopEffectsDefinitionSchema.exactOptional(),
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
  round: pipelineRoundPresetDefinitionSchema
})

export const pipelinePresetDefinitionSchema = z.strictObject({
  limits: pipelineLimitMaximumsDefinitionSchema.exactOptional(),
  limitStopEffects: pipelineLimitStopEffectsDefinitionSchema.exactOptional(),
  cycles: z.array(pipelineCyclePresetDefinitionSchema).min(1).readonly()
})

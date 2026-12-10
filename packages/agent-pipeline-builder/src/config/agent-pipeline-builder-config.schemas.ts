import { z } from 'zod'

import {
  agentPresetBuildOptionsSchema,
  agentPresetDefinitionSchema
} from '../agent/presets/agent-presets.schemas.js'
import { agentRoleSchema } from '../agent/roles/agent-roles.schemas.js'
import { documentKindFormDefinitionByKindSchema } from '../document/presets/document-kind-presets.schemas.js'

const AGENT_PRESET_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const agentPresetNameSchema = z
  .string()
  .regex(
    AGENT_PRESET_NAME_PATTERN,
    'The name of an agent preset is the name of its file: write it in kebab case, with lowercase Latin letters, digits and hyphens.'
  )

export const agentRolePresetDefinitionSchema = agentPresetDefinitionSchema.omit({ role: true })

export const agentPipelineBuilderConfigBuildOptionsSchema = agentPresetBuildOptionsSchema.omit({
  documentKindForms: true
})

export const agentPipelineBuilderConfigSchema = z.strictObject({
  outputDirectory: z.string().exactOptional(),
  buildOptions: agentPipelineBuilderConfigBuildOptionsSchema.exactOptional(),
  rolePresets: z.partialRecord(agentRoleSchema, agentRolePresetDefinitionSchema).exactOptional(),
  agentPresets: z.record(agentPresetNameSchema, agentPresetDefinitionSchema).exactOptional(),
  documentKindForms: documentKindFormDefinitionByKindSchema.exactOptional()
})

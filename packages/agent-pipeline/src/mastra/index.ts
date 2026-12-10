import { Mastra } from '@mastra/core'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

export const mastra = new Mastra({
  agents: createAgentsFromPresets({
    agentPresetByName: buildAgentPresetsFromConfig(agentPipelineBuilderConfig),
    documentKindPresetByKind: buildDocumentKindPresets(agentPipelineBuilderConfig.documentKindForms)
  })
})

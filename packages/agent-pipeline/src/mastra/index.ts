import { Mastra } from '@mastra/core'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets,
  buildPipelinePresetsFromConfig
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'
import { repositoryDirectory, workspaceDirectory, worktreesDirectory } from '@/config'
import { createPipelineWorkflows } from '@/workflows'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

const agentPresetByName = buildAgentPresetsFromConfig(agentPipelineBuilderConfig)
const documentKindPresetByKind = buildDocumentKindPresets(
  agentPipelineBuilderConfig.documentKindForms
)
const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

export const mastra = new Mastra({
  agents: agentByName,
  workflows: createPipelineWorkflows({
    pipelinePresetByName: buildPipelinePresetsFromConfig(agentPipelineBuilderConfig),
    agentByName,
    agentPresetByName,
    documentKindPresetByKind,
    tasksDirectory: workspaceDirectory,
    worktreeSettings:
      repositoryDirectory === undefined ? undefined : { repositoryDirectory, worktreesDirectory }
  })
})

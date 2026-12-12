import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets,
  buildPipelinePresetsFromConfig
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'
import {
  dataDirectory,
  repositoryDirectory,
  workspaceDirectory,
  worktreesDirectory
} from '@/config'
import { createPipelineMastra } from '@/instance'
import { createPipelineWorkflows } from '@/workflows'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

const agentPresetByName = buildAgentPresetsFromConfig(agentPipelineBuilderConfig)
const documentKindPresetByKind = buildDocumentKindPresets(
  agentPipelineBuilderConfig.documentKindForms
)
const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

export const mastra = createPipelineMastra({
  agentByName,
  workflowByName: createPipelineWorkflows({
    pipelinePresetByName: buildPipelinePresetsFromConfig(agentPipelineBuilderConfig),
    agentByName,
    agentPresetByName,
    documentKindPresetByKind,
    tasksDirectory: workspaceDirectory,
    worktreeSettings:
      repositoryDirectory === undefined ? undefined : { repositoryDirectory, worktreesDirectory }
  }),
  dataDirectory
})

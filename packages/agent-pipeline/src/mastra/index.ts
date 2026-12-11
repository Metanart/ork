import { Mastra } from '@mastra/core'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'
import { repositoryDirectory, workspaceDirectory, worktreesDirectory } from '@/config'
import { selectRoundAgents } from '@/rounds'
import { createDevelopAndReviewWorkflow, DEVELOP_AND_REVIEW_WORKFLOW_ID } from '@/workflows'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

const ROUND_LIMIT = 3

const agentPresetByName = buildAgentPresetsFromConfig(agentPipelineBuilderConfig)
const documentKindPresetByKind = buildDocumentKindPresets(
  agentPipelineBuilderConfig.documentKindForms
)
const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

export const mastra = new Mastra({
  agents: agentByName,
  workflows: {
    [DEVELOP_AND_REVIEW_WORKFLOW_ID]: createDevelopAndReviewWorkflow({
      ...selectRoundAgents({ agentByName, agentPresetByName }),
      documentKindPresetByKind,
      tasksDirectory: workspaceDirectory,
      roundLimit: ROUND_LIMIT,
      worktreeSettings:
        repositoryDirectory === undefined ? undefined : { repositoryDirectory, worktreesDirectory }
    })
  }
})

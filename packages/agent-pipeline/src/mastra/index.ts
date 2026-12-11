import { Mastra } from '@mastra/core'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'
import { repositoryDirectory, workspaceDirectory, worktreesDirectory } from '@/config'
import { selectDesignRoundAgents, selectRoundAgents } from '@/rounds'
import {
  createDesignAndReviewWorkflow,
  createDesignThenDevelopWorkflow,
  createDevelopAndReviewWorkflow,
  DESIGN_AND_REVIEW_WORKFLOW_ID,
  DESIGN_THEN_DEVELOP_WORKFLOW_ID,
  DEVELOP_AND_REVIEW_WORKFLOW_ID
} from '@/workflows'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

const ROUND_LIMIT = 3

const agentPresetByName = buildAgentPresetsFromConfig(agentPipelineBuilderConfig)
const documentKindPresetByKind = buildDocumentKindPresets(
  agentPipelineBuilderConfig.documentKindForms
)
const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })
const roundWorkflowSettings = {
  documentKindPresetByKind,
  tasksDirectory: workspaceDirectory,
  roundLimit: ROUND_LIMIT,
  worktreeSettings:
    repositoryDirectory === undefined ? undefined : { repositoryDirectory, worktreesDirectory }
}

export const mastra = new Mastra({
  agents: agentByName,
  workflows: {
    [DEVELOP_AND_REVIEW_WORKFLOW_ID]: createDevelopAndReviewWorkflow({
      ...selectRoundAgents({ agentByName, agentPresetByName }),
      ...roundWorkflowSettings
    }),
    [DESIGN_AND_REVIEW_WORKFLOW_ID]: createDesignAndReviewWorkflow({
      ...selectDesignRoundAgents({ agentByName, agentPresetByName }),
      ...roundWorkflowSettings
    }),
    [DESIGN_THEN_DEVELOP_WORKFLOW_ID]: createDesignThenDevelopWorkflow({
      ...selectDesignRoundAgents({ agentByName, agentPresetByName }),
      ...selectRoundAgents({ agentByName, agentPresetByName }),
      ...roundWorkflowSettings
    })
  }
})

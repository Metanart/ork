import type { WORKSPACE_TOOLS } from '@mastra/core/workspace'

import type { AGENT_PIPELINE_TOOL_NAMES } from './agent-tool.js'

export type TAgentWorkspaceToolName =
  (typeof WORKSPACE_TOOLS.FILESYSTEM)[keyof typeof WORKSPACE_TOOLS.FILESYSTEM]

export type TAgentPipelineToolName = (typeof AGENT_PIPELINE_TOOL_NAMES)[number]

export type TAgentToolName = TAgentWorkspaceToolName | TAgentPipelineToolName

import type { WORKSPACE_TOOLS } from '@mastra/core/workspace'

export type TAgentToolName =
  (typeof WORKSPACE_TOOLS.FILESYSTEM)[keyof typeof WORKSPACE_TOOLS.FILESYSTEM]

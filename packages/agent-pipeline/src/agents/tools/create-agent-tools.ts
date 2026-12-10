import type { Tool } from '@mastra/core/tools'

import { AgentAdapterError } from '../agent-adapter-error.js'

import { FINISH_DOCUMENT_TOOL_NAME } from './agent-tool-names.js'
import type { TCreateAgentToolsOptions } from './agent-tools.types.js'
import { createFinishDocumentTool } from './create-finish-document-tool.js'

export function createAgentTools({
  agentPresetName,
  agentPreset,
  documentKindPresetByKind
}: TCreateAgentToolsOptions): Record<string, Tool> {
  return Object.fromEntries(
    agentPreset.tools.map((toolPreset) => {
      if (toolPreset.name !== FINISH_DOCUMENT_TOOL_NAME) {
        throw new AgentAdapterError(
          'TOOL_NOT_SUPPORTED',
          `The agent preset "${agentPresetName}" has the tool "${toolPreset.name}", and the adapter does not carry it out`,
          { agentPresetName, toolName: toolPreset.name }
        )
      }
      return [
        toolPreset.name,
        createFinishDocumentTool({
          toolPreset,
          writtenDocumentKinds: agentPreset.writtenDocumentKinds,
          documentKindPresetByKind
        })
      ]
    })
  )
}

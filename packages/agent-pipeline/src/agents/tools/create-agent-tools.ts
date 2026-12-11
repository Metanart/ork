import type { Tool } from '@mastra/core/tools'

import { AgentAdapterError } from '../agent-adapter-error.js'

import { FINISH_DOCUMENT_TOOL_NAME, SUBMIT_VERDICT_TOOL_NAME } from './agent-tool-names.js'
import type { TCreateAgentToolsOptions } from './agent-tools.types.js'
import { createFinishDocumentTool } from './create-finish-document-tool.js'
import { createSubmitVerdictTool } from './create-submit-verdict-tool.js'

export function createAgentTools({
  agentPresetName,
  agentPreset,
  documentKindPresetByKind
}: TCreateAgentToolsOptions): Record<string, Tool> {
  return Object.fromEntries(
    agentPreset.tools.map((toolPreset): [string, Tool] => {
      const toolName: string = toolPreset.name
      if (toolName === FINISH_DOCUMENT_TOOL_NAME) {
        return [
          toolName,
          createFinishDocumentTool({
            toolPreset,
            writtenDocumentKinds: agentPreset.writtenDocumentKinds,
            documentKindPresetByKind
          })
        ]
      }
      if (toolName === SUBMIT_VERDICT_TOOL_NAME) {
        return [toolName, createSubmitVerdictTool({ toolPreset })]
      }
      throw new AgentAdapterError(
        'TOOL_NOT_SUPPORTED',
        `The agent preset "${agentPresetName}" has the tool "${toolName}", and the adapter does not carry it out`,
        { agentPresetName, toolName }
      )
    })
  )
}

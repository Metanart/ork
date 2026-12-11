import { Agent } from '@mastra/core/agent'

import { buildAgentInstructions } from './instructions/build-agent-instructions.js'
import { findSessionDirectory, findWorkDirectory } from './session/session-request-context.js'
import { createAgentTools } from './tools/create-agent-tools.js'
import { createSessionWorkspace } from './workspace/create-session-workspace.js'
import type { TAgentModelResolver, TCreateAgentFromPresetOptions } from './agent-adapter.types.js'
import { AgentAdapterError } from './agent-adapter-error.js'

const TOOL_CALL_CONCURRENCY = 1

const resolveModelByName: TAgentModelResolver = (modelName) => modelName

export function createAgentFromPreset({
  agentPresetName,
  agentPreset,
  documentKindPresetByKind,
  resolveModel = resolveModelByName
}: TCreateAgentFromPresetOptions): Agent {
  const { model } = agentPreset
  const modelName = model.name
  if (modelName === null) {
    throw new AgentAdapterError(
      'MODEL_NAME_MISSING',
      `The agent preset "${agentPresetName}" names no model: give the model name of the tier "${model.tier}" in the config of the builder`,
      { agentPresetName }
    )
  }
  return new Agent({
    id: agentPresetName,
    name: agentPresetName,
    instructions: ({ requestContext }) =>
      buildAgentInstructions({
        agentPreset,
        hasWorkDirectory: findWorkDirectory(requestContext) !== undefined
      }),
    model: resolveModel(modelName),
    tools: createAgentTools({ agentPresetName, agentPreset, documentKindPresetByKind }),
    defaultOptions: { toolCallConcurrency: TOOL_CALL_CONCURRENCY },
    workspace: ({ requestContext }) => {
      const sessionDirectory = findSessionDirectory(requestContext)
      return sessionDirectory === undefined
        ? undefined
        : createSessionWorkspace({
            sessionDirectory,
            workDirectory: findWorkDirectory(requestContext),
            agentPreset
          })
    }
  })
}

import { Agent } from '@mastra/core/agent'

import { readGivenDocumentNames } from './given-documents/read-given-document-names.js'
import { buildAgentInstructions } from './instructions/build-agent-instructions.js'
import { findSessionDirectory, findWorkDirectory } from './session/session-request-context.js'
import { createAgentTools } from './tools/create-agent-tools.js'
import { createSessionWorkspace } from './workspace/create-session-workspace.js'
import { isGitRepository } from './workspace/is-git-repository.js'
import { resolveCommandShell } from './workspace/resolve-command-shell.js'
import type { TAgentModelResolver, TCreateAgentFromPresetOptions } from './agent-adapter.types.js'
import { AgentAdapterError } from './agent-adapter-error.js'
import { refuseUnenforcedAgentLimits } from './refuse-unenforced-agent-limits.js'

const TOOL_CALL_CONCURRENCY = 1

const PROMPT_CACHE_CONTROL = { type: 'ephemeral' } as const

const resolveModelByName: TAgentModelResolver = (modelName) => modelName

export function createAgentFromPreset({
  agentPresetName,
  agentPreset,
  documentKindPresetByKind,
  resolveModel = resolveModelByName,
  platform = process.platform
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
  refuseUnenforcedAgentLimits({ agentPresetName, agentPreset })
  return new Agent({
    id: agentPresetName,
    name: agentPresetName,
    instructions: async ({ requestContext }) => {
      const workDirectory = findWorkDirectory(requestContext)
      return buildAgentInstructions({
        agentPreset,
        hasWorkDirectory: workDirectory !== undefined,
        commandShell: resolveCommandShell(platform),
        isWorkDirectoryGitRepository:
          workDirectory !== undefined && (await isGitRepository(workDirectory))
      })
    },
    model: resolveModel(modelName),
    tools: createAgentTools({ agentPresetName, agentPreset, documentKindPresetByKind }),
    defaultOptions: {
      toolCallConcurrency: TOOL_CALL_CONCURRENCY,
      providerOptions: {
        anthropic: {
          cacheControl: PROMPT_CACHE_CONTROL,
          ...(model.effort === null ? {} : { effort: model.effort })
        }
      }
    },
    workspace: async ({ requestContext }) => {
      const sessionDirectory = findSessionDirectory(requestContext)
      if (sessionDirectory === undefined) {
        return undefined
      }
      const givenDocumentNames = await readGivenDocumentNames(sessionDirectory)
      return createSessionWorkspace({
        sessionDirectory,
        workDirectory: findWorkDirectory(requestContext),
        agentPreset,
        hasGivenDocuments: givenDocumentNames.length > 0
      })
    }
  })
}

import { z } from 'zod'

import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import {
  buildFinishDocumentToolInputSchema,
  finishDocumentToolOutputSchema,
  submitVerdictToolInputSchema,
  submitVerdictToolOutputSchema
} from '../tools/agent-tool-contracts.schemas.js'
import { DEFAULT_AGENT_TOOL_DESCRIPTIONS } from '../tools/agent-tool-descriptions.js'
import { agentToolJsonSchemaSchema } from '../tools/agent-tools.schemas.js'
import type { TAgentTool, TAgentToolPreset, TAgentToolSchema } from '../tools/agent-tools.types.js'

import type {
  TAgentPresetBuildOptions,
  TAgentToolPresetBuildParameters,
  TAgentToolSchemas
} from './agent-presets.types.js'

const JSON_SCHEMA_DIALECT_KEY = '$schema'

function buildAgentToolSchema(contractSchema: z.ZodType): TAgentToolSchema {
  const jsonSchemaEntries = Object.entries(z.toJSONSchema(contractSchema)).filter(
    ([key]) => key !== JSON_SCHEMA_DIALECT_KEY
  )

  return agentToolJsonSchemaSchema.parse(Object.fromEntries(jsonSchemaEntries))
}

function buildFinishDocumentToolSchemas(
  parameters: TAgentToolPresetBuildParameters
): TAgentToolSchemas {
  const { role, writtenDocumentKinds } = parameters

  if (writtenDocumentKinds.length === 0) {
    throw new AgentPipelineBuilderError({
      code: 'agent-tool-without-documents',
      message:
        'The tool finishes a document of the agent, and the agent writes no documents: give the agent a document kind to write or take the tool away.',
      details: { agentRole: role, agentTool: 'finish-document' }
    })
  }

  return {
    inputSchema: buildAgentToolSchema(buildFinishDocumentToolInputSchema(writtenDocumentKinds)),
    outputSchema: buildAgentToolSchema(finishDocumentToolOutputSchema)
  }
}

function buildSubmitVerdictToolSchemas(): TAgentToolSchemas {
  return {
    inputSchema: buildAgentToolSchema(submitVerdictToolInputSchema),
    outputSchema: buildAgentToolSchema(submitVerdictToolOutputSchema)
  }
}

function buildAgentToolSchemas(
  tool: TAgentTool,
  parameters: TAgentToolPresetBuildParameters
): TAgentToolSchemas {
  switch (tool) {
    case 'finish-document':
      return buildFinishDocumentToolSchemas(parameters)
    case 'submit-verdict':
      return buildSubmitVerdictToolSchemas()
  }
}

export function buildAgentToolPresets(
  parameters: TAgentToolPresetBuildParameters,
  options: TAgentPresetBuildOptions
): readonly TAgentToolPreset[] {
  return parameters.tools.map((tool) => ({
    name: tool,
    description: options.toolDescriptions?.[tool] ?? DEFAULT_AGENT_TOOL_DESCRIPTIONS[tool],
    ...buildAgentToolSchemas(tool, parameters)
  }))
}

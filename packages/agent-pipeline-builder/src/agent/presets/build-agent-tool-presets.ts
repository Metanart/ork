import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { DEFAULT_AGENT_TOOL_DESCRIPTIONS } from '../tools/agent-tool-descriptions.js'
import {
  FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS,
  SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS
} from '../tools/agent-tool-field-descriptions.js'
import type {
  TAgentTool,
  TAgentToolPreset,
  TAgentToolSchema,
  TAgentToolSchemaProperty
} from '../tools/agent-tools.types.js'
import { AGENT_VERDICTS } from '../verdicts/agent-verdicts.js'

import type {
  TAgentPresetBuildOptions,
  TAgentToolPresetBuildParameters,
  TAgentToolSchemas
} from './agent-presets.types.js'

function buildAgentToolSchema(
  properties: Readonly<Record<string, TAgentToolSchemaProperty>>
): TAgentToolSchema {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false
  }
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
    inputSchema: buildAgentToolSchema({
      documentKind: {
        type: 'string',
        enum: writtenDocumentKinds,
        description: FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.documentKind
      }
    }),
    outputSchema: buildAgentToolSchema({
      isFinished: {
        type: 'boolean',
        description: FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.isFinished
      },
      problems: {
        type: 'array',
        items: { type: 'string' },
        description: FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.problems
      }
    })
  }
}

function buildSubmitVerdictToolSchemas(): TAgentToolSchemas {
  return {
    inputSchema: buildAgentToolSchema({
      verdict: {
        type: 'string',
        enum: AGENT_VERDICTS,
        description: SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.verdict
      }
    }),
    outputSchema: buildAgentToolSchema({
      isSubmitted: {
        type: 'boolean',
        description: SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.isSubmitted
      },
      problems: {
        type: 'array',
        items: { type: 'string' },
        description: SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.problems
      }
    })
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

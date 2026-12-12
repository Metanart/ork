import { describe, expect, it } from 'vitest'

import { DEFAULT_AGENT_TOOL_DESCRIPTIONS } from '../tools/agent-tool-descriptions.js'
import {
  FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS,
  SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS
} from '../tools/agent-tool-field-descriptions.js'

import { buildAgentPreset } from './build-agent-preset.js'

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }

  return null
}

describe('buildAgentPreset', () => {
  it('builds the whole contract of the tool that finishes a document', () => {
    const agentPreset = buildAgentPreset({ role: 'developer' })

    expect(agentPreset.tools).toStrictEqual([
      {
        name: 'finish-document',
        description: DEFAULT_AGENT_TOOL_DESCRIPTIONS['finish-document'],
        inputSchema: {
          type: 'object',
          properties: {
            documentKind: {
              type: 'string',
              enum: ['report', 'handover'],
              description: FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.documentKind
            }
          },
          required: ['documentKind'],
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          properties: {
            isFinished: {
              type: 'boolean',
              description: FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.isFinished
            },
            problems: {
              type: 'array',
              items: { type: 'string' },
              description: FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.problems
            }
          },
          required: ['isFinished', 'problems'],
          additionalProperties: false
        }
      }
    ])
  })

  it('builds the whole contract of the tool that submits a verdict', () => {
    const agentPreset = buildAgentPreset({ role: 'reviewer', tools: ['submit-verdict'] })

    expect(agentPreset.tools).toStrictEqual([
      {
        name: 'submit-verdict',
        description: DEFAULT_AGENT_TOOL_DESCRIPTIONS['submit-verdict'],
        inputSchema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['approved', 'changes-required'],
              description: SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.verdict
            }
          },
          required: ['verdict'],
          additionalProperties: false
        },
        outputSchema: {
          type: 'object',
          properties: {
            isSubmitted: {
              type: 'boolean',
              description: SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.isSubmitted
            },
            problems: {
              type: 'array',
              items: { type: 'string' },
              description: SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.problems
            }
          },
          required: ['isSubmitted', 'problems'],
          additionalProperties: false
        }
      }
    ])
  })

  it.each([
    { role: 'developer', expectedDocumentKinds: ['report', 'handover'] },
    { role: 'reviewer', expectedDocumentKinds: ['findings', 'handover'] },
    { role: 'architect', expectedDocumentKinds: ['design', 'findings', 'handover'] },
    { role: 'manager', expectedDocumentKinds: ['task', 'plan', 'design'] }
  ] as const)(
    'lets the $role finish only the document kinds that it writes',
    ({ role, expectedDocumentKinds }) => {
      const agentPreset = buildAgentPreset({ role })

      expect(agentPreset.tools[0]?.inputSchema.properties['documentKind']).toMatchObject({
        enum: expectedDocumentKinds
      })
    }
  )

  it('lets the agent finish the document kinds that the definition gives', () => {
    const agentPreset = buildAgentPreset({ role: 'developer', writtenDocumentKinds: ['analysis'] })

    expect(agentPreset.tools[0]?.inputSchema.properties['documentKind']).toMatchObject({
      enum: ['analysis']
    })
  })

  it('keeps the tools in the order of the definition', () => {
    const agentPreset = buildAgentPreset({
      role: 'reviewer',
      tools: ['submit-verdict', 'finish-document']
    })

    expect(agentPreset.tools.map((toolPreset) => toolPreset.name)).toStrictEqual([
      'submit-verdict',
      'finish-document'
    ])
  })

  it('uses the custom description of a tool instead of the default one', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { toolDescriptions: { 'finish-document': 'A custom description.' } }
    )

    expect(agentPreset.tools[0]?.description).toBe('A custom description.')
  })

  it('keeps the default description of a tool that has no custom one', () => {
    const agentPreset = buildAgentPreset(
      { role: 'developer' },
      { toolDescriptions: { 'submit-verdict': 'A custom description.' } }
    )

    expect(agentPreset.tools[0]?.description).toBe(
      DEFAULT_AGENT_TOOL_DESCRIPTIONS['finish-document']
    )
  })

  it('rejects the tool that finishes a document for an agent that writes no documents', () => {
    const buildError = catchError(() =>
      buildAgentPreset({ role: 'developer', writtenDocumentKinds: [] })
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'agent-tool-without-documents',
      details: { agentRole: 'developer', agentTool: 'finish-document' }
    })
  })

  it('builds the tool that submits a verdict for an agent that writes no documents', () => {
    const agentPreset = buildAgentPreset({
      role: 'reviewer',
      tools: ['submit-verdict'],
      writtenDocumentKinds: []
    })

    expect(agentPreset.tools.map((toolPreset) => toolPreset.name)).toStrictEqual(['submit-verdict'])
  })
})

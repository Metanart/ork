import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Agent } from '@mastra/core/agent'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentPreset
} from '@metanart/agent-pipeline-builder'

import { openSessionDocuments } from './documents/open-session-documents.js'
import { readFinishedDocumentKinds } from './documents/read-finished-document-kinds.js'
import { resolveDocumentFilePath } from './documents/session-document-paths.js'
import { createSessionRequestContext } from './session/session-request-context.js'
import { writeFilledDocumentText } from './test-fixtures/document-texts.js'
import {
  createScriptedModel,
  type TScriptedAnswer,
  type TScriptedModel
} from './test-fixtures/scripted-model.js'
import { useTemporaryDirectories } from './test-fixtures/temporary-directory.js'
import { AgentAdapterError } from './agent-adapter-error.js'
import { createAgentFromPreset } from './create-agent-from-preset.js'

const MODEL_NAME = 'test-provider/test-model'
const MESSAGE = 'Name your documents.'
const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()
const FILLED_REPORT_TEXT = writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.report)
const WRITE_REPORT: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: 'mastra_workspace_write_file',
      input: { path: '/documents/report.md', content: FILLED_REPORT_TEXT }
    }
  ]
}
const FINISH_REPORT: TScriptedAnswer = {
  toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'report' } }]
}
const SAY_DONE: TScriptedAnswer = { text: 'The work is done.' }

const createTemporaryDirectory = useTemporaryDirectories()

function buildDeveloperPreset(modelName: string | null = MODEL_NAME): TAgentPreset {
  return buildAgentPreset(
    { role: 'developer' },
    modelName === null ? {} : { modelNameByTier: { balanced: modelName } }
  )
}

function createDeveloperAgent(scriptedModel: TScriptedModel): Agent {
  return createAgentFromPreset({
    agentPresetName: 'developer',
    agentPreset: buildDeveloperPreset(),
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    resolveModel: () => scriptedModel.model
  })
}

async function openDeveloperSession(): Promise<string> {
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: buildDeveloperPreset().writtenDocumentKinds,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  return sessionDirectory
}

async function runDeveloperSession(
  answers: readonly TScriptedAnswer[]
): Promise<{ readonly sessionDirectory: string; readonly scriptedModel: TScriptedModel }> {
  const sessionDirectory = await openDeveloperSession()
  const scriptedModel = createScriptedModel(answers)
  await createDeveloperAgent(scriptedModel).generate('Write your report.', {
    requestContext: createSessionRequestContext(sessionDirectory),
    maxSteps: answers.length
  })
  return { sessionDirectory, scriptedModel }
}

function readReport(sessionDirectory: string): Promise<string> {
  return readFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'utf8')
}

function matchToolResult(toolName: string, toolOutput: unknown): unknown {
  return expect.objectContaining({
    role: 'tool',
    content: [
      expect.objectContaining({
        type: 'tool-result',
        toolName,
        output: expect.objectContaining({ value: toolOutput })
      })
    ]
  })
}

describe('createAgentFromPreset', () => {
  it('gives the model the instructions of the preset and then says where the documents are', async () => {
    const agentPreset = buildDeveloperPreset()
    const scriptedModel = createScriptedModel([SAY_DONE])

    await createDeveloperAgent(scriptedModel).generate(MESSAGE)

    expect(scriptedModel.prompts[0]?.[0]).toEqual({
      role: 'system',
      content:
        agentPreset.instructions +
        '\n\n' +
        'Your documents are files: "report" at /documents/report.md, "handover" at /documents/handover.md. ' +
        'Each file already has the headings of its required sections. ' +
        'Write a document into its file, and finish it with the tool "finish-document" when it is complete.'
    })
  })

  it('gives the message to the model after the instructions', async () => {
    const scriptedModel = createScriptedModel([SAY_DONE])

    await createDeveloperAgent(scriptedModel).generate(MESSAGE)

    expect(scriptedModel.prompts[0]?.slice(1)).toEqual([
      expect.objectContaining({
        role: 'user',
        content: [expect.objectContaining({ type: 'text', text: MESSAGE })]
      })
    ])
  })

  it('calls the model once for a message that needs no tool', async () => {
    const scriptedModel = createScriptedModel([SAY_DONE])

    await createDeveloperAgent(scriptedModel).generate(MESSAGE)

    expect(scriptedModel.prompts).toHaveLength(1)
  })

  it('returns the answer of the model', async () => {
    const answer = await createDeveloperAgent(createScriptedModel([SAY_DONE])).generate(MESSAGE)

    expect(answer.text).toBe('The work is done.')
  })

  it('asks for the model that the preset names', () => {
    const requestedModelNames: string[] = []

    createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset('test-provider/another-model'),
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      resolveModel: (modelName) => {
        requestedModelNames.push(modelName)
        return createScriptedModel([]).model
      }
    })

    expect(requestedModelNames).toEqual(['test-provider/another-model'])
  })

  it('gives the model name of the preset to Mastra when no model resolver is given', async () => {
    const agent = createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset: buildDeveloperPreset('anthropic/claude-sonnet-5-5'),
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
    })

    const model = await agent.getModel()

    expect({ provider: model.provider, modelId: model.modelId }).toEqual({
      provider: 'anthropic',
      modelId: 'claude-sonnet-5-5'
    })
  })

  it('names the agent by the name of its preset', () => {
    const agent = createAgentFromPreset({
      agentPresetName: 'backend-developer',
      agentPreset: buildDeveloperPreset(),
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      resolveModel: () => createScriptedModel([]).model
    })

    expect({ id: agent.id, name: agent.name }).toEqual({
      id: 'backend-developer',
      name: 'backend-developer'
    })
  })

  it('refuses a preset that names no model', () => {
    const createAgent = (): unknown =>
      createAgentFromPreset({
        agentPresetName: 'developer',
        agentPreset: buildDeveloperPreset(null),
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
      })

    expect(createAgent).toThrowError(AgentAdapterError)
    expect(createAgent).toThrowError(
      expect.objectContaining({
        code: 'MODEL_NAME_MISSING',
        details: { agentPresetName: 'developer' }
      })
    )
  })

  it('refuses a preset with a tool that the adapter does not carry out', () => {
    const createAgent = (): unknown =>
      createAgentFromPreset({
        agentPresetName: 'reviewer',
        agentPreset: buildAgentPreset(
          { role: 'reviewer' },
          { modelNameByTier: { strong: MODEL_NAME } }
        ),
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
      })

    expect(createAgent).toThrowError(
      expect.objectContaining({
        code: 'TOOL_NOT_SUPPORTED',
        details: { agentPresetName: 'reviewer', toolName: 'submit-verdict' }
      })
    )
  })
})

describe('an agent in a session', () => {
  it('writes its document into the file of the session', async () => {
    const { sessionDirectory } = await runDeveloperSession([WRITE_REPORT, SAY_DONE])

    expect(await readReport(sessionDirectory)).toBe(FILLED_REPORT_TEXT)
  })

  it('finishes a document that it has written', async () => {
    const { sessionDirectory, scriptedModel } = await runDeveloperSession([
      WRITE_REPORT,
      FINISH_REPORT,
      SAY_DONE
    ])

    expect(scriptedModel.prompts[2]).toContainEqual(
      matchToolResult('finish-document', { isFinished: true, problems: [] })
    )
    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: ['report', 'handover']
      })
    ).toEqual(['report'])
  })

  it('learns what its document lacks when it finishes it too early', async () => {
    const { sessionDirectory, scriptedModel } = await runDeveloperSession([FINISH_REPORT, SAY_DONE])

    expect(scriptedModel.prompts[1]).toContainEqual(
      matchToolResult('finish-document', {
        isFinished: false,
        problems: [
          expect.stringContaining('What was done'),
          expect.stringContaining('Decisions'),
          expect.stringContaining('What was checked')
        ]
      })
    )
    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: ['report', 'handover']
      })
    ).toEqual([])
  })

  it('cannot change a document that it has finished', async () => {
    const { sessionDirectory } = await runDeveloperSession([
      WRITE_REPORT,
      FINISH_REPORT,
      {
        toolCalls: [
          {
            toolName: 'mastra_workspace_write_file',
            input: { path: '/documents/report.md', content: 'Changed after the finish.' }
          }
        ]
      },
      SAY_DONE
    ])

    expect(await readReport(sessionDirectory)).toBe(FILLED_REPORT_TEXT)
  })

  it('is told that the document is finished when it tries to change it', async () => {
    const { scriptedModel } = await runDeveloperSession([
      WRITE_REPORT,
      FINISH_REPORT,
      {
        toolCalls: [
          {
            toolName: 'mastra_workspace_write_file',
            input: { path: '/documents/report.md', content: 'Changed after the finish.' }
          }
        ]
      },
      SAY_DONE
    ])

    expect(JSON.stringify(scriptedModel.prompts[3])).toContain(
      'The document \\"report\\" is finished and can no longer be changed.'
    )
  })

  it('has the tools of its preset and the file tools', async () => {
    const { scriptedModel } = await runDeveloperSession([SAY_DONE])

    expect(scriptedModel.toolNamesByCall[0]).toEqual(
      expect.arrayContaining([
        'finish-document',
        'mastra_workspace_read_file',
        'mastra_workspace_write_file',
        'mastra_workspace_edit_file'
      ])
    )
  })

  it('has no file tools outside a session', async () => {
    const scriptedModel = createScriptedModel([SAY_DONE])

    await createDeveloperAgent(scriptedModel).generate(MESSAGE)

    expect(scriptedModel.toolNamesByCall[0]).toEqual(['finish-document'])
  })
})

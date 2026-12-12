import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Agent } from '@mastra/core/agent'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentCapability,
  type TAgentPreset
} from '@metanart/agent-pipeline-builder'

import {
  createScriptedModel,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories,
  writeFilledDocumentText
} from '@/test-fixtures'

import { openSessionDocuments } from './documents/open-session-documents.js'
import { readFinishedDocumentKinds } from './documents/read-finished-document-kinds.js'
import { resolveDocumentFilePath } from './documents/session-document-paths.js'
import { resolveGivenDocumentsDirectory } from './given-documents/given-document-paths.js'
import { openGivenDocuments } from './given-documents/open-given-documents.js'
import { createSessionRequestContext } from './session/session-request-context.js'
import { readSessionVerdict } from './verdict/read-session-verdict.js'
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
const GIVEN_REPORT_TEXT = 'The report of another agent.'
const WRITE_FINDINGS: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: 'mastra_workspace_write_file',
      input: {
        path: '/documents/findings.md',
        content: writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.findings)
      }
    }
  ]
}
const FINISH_FINDINGS: TScriptedAnswer = {
  toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'findings' } }]
}
const SUBMIT_CHANGES_REQUIRED: TScriptedAnswer = {
  toolCalls: [{ toolName: 'submit-verdict', input: { verdict: 'changes-required' } }]
}
const NOTES_TEXT = 'The notes of the work folder.'
const PRINT_MARKER_SCRIPT = "console.log('printed-' + 'by-the-command')\n"
const PRINT_LATE_SCRIPT = "setTimeout(() => console.log('printed-' + 'too-late'), 20000)\n"
const COMMAND_TOOL_NAME = 'mastra_workspace_execute_command'
const LONG_NOTES_LINE_COUNT = 400
const LONG_NOTES_TEXT = [...Array(LONG_NOTES_LINE_COUNT).keys()]
  .map(
    (lineIndex) =>
      `Line ${lineIndex + 1} of the long notes tells a small part of the long story of the work folder.`
  )
  .join('\n')
const FIRST_LONG_NOTES_LINE = 'Line 1 of the long notes'
const MIDDLE_LONG_NOTES_LINE = 'Line 200 of the long notes'
const LAST_LONG_NOTES_LINE = 'Line 400 of the long notes'
const PRINT_LONG_NOTES_SCRIPT =
  "import { readFileSync } from 'node:fs'\nconsole.log(readFileSync('long-notes.txt', 'utf8'))\n"
const READ_LONG_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/long-notes.txt' } }]
}
const PRINT_LONG_NOTES: TScriptedAnswer = {
  toolCalls: [
    { toolName: COMMAND_TOOL_NAME, input: { command: 'node print-long-notes.mjs', tail: 0 } }
  ]
}
const SMALL_TOOL_RESULT_TOKEN_LIMIT = 200
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const CHANGE_NOTES: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: 'mastra_workspace_write_file',
      input: { path: '/work/notes.txt', content: 'The changed notes.' }
    }
  ]
}
const WORK_FOLDER_INSTRUCTIONS = 'The work folder is at /work for the file tools.'
const READ_FILES_INSTRUCTIONS =
  'You can read the files of the work folder, but you cannot change them.'
const WRITE_FILES_INSTRUCTIONS = 'You can read and change the files of the work folder.'
const RUN_COMMANDS_INSTRUCTIONS = 'You can run commands in the work folder.'
const COMMAND_INSTRUCTIONS =
  'A command runs inside the work folder and names its files without /work: ' +
  'the file /work/src/main.ts is src/main.ts for a command.'
const CMD_SHELL_INSTRUCTIONS =
  'Commands run in cmd.exe of Windows, not in a Unix shell. ' +
  'Join commands with "&&", not with ";", and send unwanted output to nul, not to /dev/null. ' +
  'Do not rely on Unix programs such as ls, cat, grep and head: use dir, type and findstr.'
const GIT_REPOSITORY_INSTRUCTIONS =
  'The work folder is a git repository: ' +
  'git status and git diff show what was changed in it since the last commit.'

const createTemporaryDirectory = useTemporaryDirectories()

function buildDeveloperPreset(modelName: string | null = MODEL_NAME): TAgentPreset {
  return buildAgentPreset(
    { role: 'developer' },
    modelName === null ? {} : { modelNameByTier: { balanced: modelName } }
  )
}

function buildPresetWithUnknownTool(): TAgentPreset {
  const agentPreset = buildDeveloperPreset()
  const presetText = JSON.stringify({
    ...agentPreset,
    tools: [...agentPreset.tools, { ...agentPreset.tools[0], name: 'unknown-tool' }]
  })
  const presetFromFile: TAgentPreset = JSON.parse(presetText)
  return presetFromFile
}

async function runReviewerSession(
  answers: readonly TScriptedAnswer[]
): Promise<{ readonly sessionDirectory: string; readonly scriptedModel: TScriptedModel }> {
  const agentPreset = buildAgentPreset(
    { role: 'reviewer' },
    { modelNameByTier: { strong: MODEL_NAME } }
  )
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: agentPreset.writtenDocumentKinds,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  const scriptedModel = createScriptedModel(answers)
  await createAgentFromPreset({
    agentPresetName: 'reviewer',
    agentPreset,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    resolveModel: () => scriptedModel.model
  }).generate('Review the work.', {
    requestContext: createSessionRequestContext({ sessionDirectory }),
    maxSteps: answers.length
  })
  return { sessionDirectory, scriptedModel }
}

function createDeveloperAgent(
  scriptedModel: TScriptedModel,
  agentPreset: TAgentPreset = buildDeveloperPreset(),
  platform?: NodeJS.Platform
): Agent {
  return createAgentFromPreset({
    agentPresetName: 'developer',
    agentPreset,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    resolveModel: () => scriptedModel.model,
    ...(platform === undefined ? {} : { platform })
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
    requestContext: createSessionRequestContext({ sessionDirectory }),
    maxSteps: answers.length
  })
  return { sessionDirectory, scriptedModel }
}

function readReport(sessionDirectory: string): Promise<string> {
  return readFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'utf8')
}

type TWorkSessionOptions = {
  readonly answers: readonly TScriptedAnswer[]
  readonly capabilities?: readonly TAgentCapability[]
  readonly toolCallDurationLimit?: number
  readonly toolResultTokenLimit?: number | null
  readonly hasWorkDirectory?: boolean
  readonly platform?: NodeJS.Platform
  readonly gitEntry?: 'folder' | 'file'
  readonly workFolderInstructions?: string
}

type TWorkSession = {
  readonly sessionDirectory: string
  readonly workDirectory: string
  readonly scriptedModel: TScriptedModel
}

async function runWorkSession({
  answers,
  capabilities = ['read-files', 'write-files', 'run-commands'],
  toolCallDurationLimit,
  toolResultTokenLimit,
  hasWorkDirectory = true,
  platform,
  gitEntry,
  workFolderInstructions
}: TWorkSessionOptions): Promise<TWorkSession> {
  const sessionDirectory = await openDeveloperSession()
  const workDirectory = join(await createTemporaryDirectory(), 'work')
  await mkdir(workDirectory)
  if (gitEntry === 'folder') {
    await mkdir(join(workDirectory, '.git'))
  }
  if (gitEntry === 'file') {
    await writeFile(join(workDirectory, '.git'), 'gitdir: ../repository/.git/worktrees/work\n')
  }
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  await writeFile(join(workDirectory, 'print-marker.mjs'), PRINT_MARKER_SCRIPT)
  await writeFile(join(workDirectory, 'print-late.mjs'), PRINT_LATE_SCRIPT)
  await writeFile(join(workDirectory, 'long-notes.txt'), LONG_NOTES_TEXT)
  await writeFile(join(workDirectory, 'print-long-notes.mjs'), PRINT_LONG_NOTES_SCRIPT)
  const scriptedModel = createScriptedModel(answers)
  const builtAgentPreset = buildAgentPreset(
    {
      role: 'developer',
      capabilities,
      toolCall: {
        limits: {
          ...(toolCallDurationLimit === undefined ? {} : { duration: toolCallDurationLimit }),
          ...(toolResultTokenLimit === undefined
            ? {}
            : { 'tool-result-token-count': toolResultTokenLimit })
        }
      }
    },
    { modelNameByTier: { balanced: MODEL_NAME } }
  )
  const agentPreset =
    workFolderInstructions === undefined
      ? builtAgentPreset
      : { ...builtAgentPreset, workFolderInstructions }
  await createDeveloperAgent(scriptedModel, agentPreset, platform).generate('Do the work.', {
    requestContext: createSessionRequestContext(
      hasWorkDirectory ? { sessionDirectory, workDirectory } : { sessionDirectory }
    ),
    maxSteps: answers.length
  })
  return { sessionDirectory, workDirectory, scriptedModel }
}

function readSystemText(scriptedModel: TScriptedModel): string {
  return JSON.stringify(
    scriptedModel.prompts[0]?.filter((message) =>
      typeof message === 'object' && message !== null && 'role' in message
        ? message.role === 'system'
        : false
    )
  )
}

async function runGivenDocumentSession(
  answers: readonly TScriptedAnswer[]
): Promise<{ readonly sessionDirectory: string; readonly scriptedModel: TScriptedModel }> {
  const temporaryDirectory = await createTemporaryDirectory()
  const sessionDirectory = join(temporaryDirectory, 'session')
  const givenReportPath = join(temporaryDirectory, 'report.md')
  await writeFile(givenReportPath, GIVEN_REPORT_TEXT)
  await openGivenDocuments({ sessionDirectory, givenDocumentPaths: [givenReportPath] })
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: buildDeveloperPreset().writtenDocumentKinds,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  const scriptedModel = createScriptedModel(answers)
  await createDeveloperAgent(scriptedModel).generate('Go on with the work.', {
    requestContext: createSessionRequestContext({ sessionDirectory }),
    maxSteps: answers.length
  })
  return { sessionDirectory, scriptedModel }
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
        'Your documents are files: "report" at /documents/report.md, "handover" at /documents/handover.md.'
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

  it('refuses a preset with a limit that the agents module does not enforce', () => {
    const createAgent = (): unknown =>
      createAgentFromPreset({
        agentPresetName: 'developer',
        agentPreset: buildAgentPreset(
          { role: 'developer', session: { limits: { cost: 5_000_000 } } },
          { modelNameByTier: { balanced: MODEL_NAME } }
        ),
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
      })

    expect(createAgent).toThrowError(
      expect.objectContaining({
        code: 'AGENT_LIMIT_NOT_ENFORCED',
        details: {
          agentPresetName: 'developer',
          scope: 'agent-session',
          limit: 'cost',
          stopEffect: 'end-after-agent-step'
        }
      })
    )
  })

  it('refuses a preset with a tool that the adapter does not carry out', () => {
    const createAgent = (): unknown =>
      createAgentFromPreset({
        agentPresetName: 'developer',
        agentPreset: buildPresetWithUnknownTool(),
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
      })

    expect(createAgent).toThrowError(
      expect.objectContaining({
        code: 'TOOL_NOT_SUPPORTED',
        details: { agentPresetName: 'developer', toolName: 'unknown-tool' }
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

  it('finishes a document in the step in which it wrote it', async () => {
    const { sessionDirectory } = await runDeveloperSession([
      {
        toolCalls: [
          {
            toolName: 'mastra_workspace_write_file',
            input: { path: '/documents/report.md', content: FILLED_REPORT_TEXT }
          },
          { toolName: 'finish-document', input: { documentKind: 'report' } }
        ]
      },
      SAY_DONE
    ])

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

describe('an agent in a session with a work folder', () => {
  it('reads a file of the work folder', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [READ_NOTES, SAY_DONE] })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('changes a file of the work folder', async () => {
    const { workDirectory } = await runWorkSession({ answers: [CHANGE_NOTES, SAY_DONE] })

    expect(await readFile(join(workDirectory, 'notes.txt'), 'utf8')).toBe('The changed notes.')
  })

  it('runs a command in the work folder and gets its output', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [
        {
          toolCalls: [{ toolName: COMMAND_TOOL_NAME, input: { command: 'node print-marker.mjs' } }]
        },
        SAY_DONE
      ]
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain('printed-by-the-command')
  })

  it('stops a command that runs longer than the limit of the preset', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [
        { toolCalls: [{ toolName: COMMAND_TOOL_NAME, input: { command: 'node print-late.mjs' } }] },
        SAY_DONE
      ],
      toolCallDurationLimit: 500
    })

    expect(scriptedModel.prompts).toHaveLength(2)
    expect(JSON.stringify(scriptedModel.prompts[1])).not.toContain('printed-too-late')
  }, 15000)

  it('reads a long file of the work folder in full within the tool result token count of the preset', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [READ_LONG_NOTES, SAY_DONE] })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(LAST_LONG_NOTES_LINE)
  })

  it('cuts a file read at the tool result token count of the preset and keeps its start', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [READ_LONG_NOTES, SAY_DONE],
      toolResultTokenLimit: SMALL_TOOL_RESULT_TOKEN_LIMIT
    })

    const secondPromptText = JSON.stringify(scriptedModel.prompts[1])
    expect(secondPromptText).toContain(FIRST_LONG_NOTES_LINE)
    expect(secondPromptText).not.toContain(LAST_LONG_NOTES_LINE)
  })

  it('reads a long file in full when the preset switches the tool result token count off', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [READ_LONG_NOTES, SAY_DONE],
      toolResultTokenLimit: null
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(LAST_LONG_NOTES_LINE)
  })

  it('gets the whole long output of a command within the tool result token count of the preset', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [PRINT_LONG_NOTES, SAY_DONE] })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(MIDDLE_LONG_NOTES_LINE)
  })

  it('cuts the output of a command at the tool result token count of the preset', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [PRINT_LONG_NOTES, SAY_DONE],
      toolResultTokenLimit: SMALL_TOOL_RESULT_TOKEN_LIMIT
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).not.toContain(MIDDLE_LONG_NOTES_LINE)
  })

  it('cannot change a file of the work folder without the right to write files', async () => {
    const { workDirectory } = await runWorkSession({
      answers: [CHANGE_NOTES, SAY_DONE],
      capabilities: ['read-files', 'run-commands']
    })

    expect(await readFile(join(workDirectory, 'notes.txt'), 'utf8')).toBe(NOTES_TEXT)
  })

  it('reads a file of the work folder without the right to write files', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [READ_NOTES, SAY_DONE],
      capabilities: ['read-files']
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('writes its document without the right to write files', async () => {
    const { sessionDirectory } = await runWorkSession({
      answers: [WRITE_REPORT, SAY_DONE],
      capabilities: ['read-files']
    })

    expect(await readReport(sessionDirectory)).toBe(FILLED_REPORT_TEXT)
  })

  it('does not see the work folder without the right to read files', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [READ_NOTES, SAY_DONE],
      capabilities: []
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).not.toContain(NOTES_TEXT)
  })

  it('has the command tool with the right to run commands', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE] })

    expect(scriptedModel.toolNamesByCall[0]).toContain(COMMAND_TOOL_NAME)
  })

  it('has no command tool without the right to run commands', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['read-files', 'write-files']
    })

    expect(scriptedModel.toolNamesByCall[0]).not.toContain(COMMAND_TOOL_NAME)
  })

  it('has no command tool in a session without a work folder', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE], hasWorkDirectory: false })

    expect(scriptedModel.toolNamesByCall[0]).not.toContain(COMMAND_TOOL_NAME)
  })

  it('leaves no link to the documents in the work folder', async () => {
    const { workDirectory } = await runWorkSession({
      answers: [
        {
          toolCalls: [{ toolName: COMMAND_TOOL_NAME, input: { command: 'node print-marker.mjs' } }]
        },
        SAY_DONE
      ]
    })

    expect((await readdir(workDirectory)).sort()).toEqual([
      'long-notes.txt',
      'notes.txt',
      'print-late.mjs',
      'print-long-notes.mjs',
      'print-marker.mjs'
    ])
  })

  it('is told where the work folder is and where a command runs', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE] })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify(
        '\n\n' +
          WRITE_FILES_INSTRUCTIONS +
          ' ' +
          RUN_COMMANDS_INSTRUCTIONS +
          ' ' +
          WORK_FOLDER_INSTRUCTIONS +
          ' ' +
          COMMAND_INSTRUCTIONS
      ).slice(1, -1)
    )
  })

  it('is told that it cannot change the files without the right to write files', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['read-files']
    })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify('\n\n' + READ_FILES_INSTRUCTIONS + ' ' + WORK_FOLDER_INSTRUCTIONS).slice(1, -1)
    )
  })

  it('is told what its preset says about the work folder before where the work folder is', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['read-files'],
      workFolderInstructions: 'Look at the files and leave them as they are.'
    })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify(
        '\n\nLook at the files and leave them as they are. ' + WORK_FOLDER_INSTRUCTIONS
      ).slice(1, -1)
    )
  })

  it('is told nothing about commands without the right to run commands', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['read-files', 'write-files']
    })

    expect(readSystemText(scriptedModel)).not.toContain('A command runs')
  })

  it('is told only that it can run commands in the work folder with the right to run commands alone', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['run-commands']
    })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify('\n\n' + RUN_COMMANDS_INSTRUCTIONS).slice(1, -1)
    )
    expect(readSystemText(scriptedModel)).not.toContain(WORK_FOLDER_INSTRUCTIONS)
    expect(readSystemText(scriptedModel)).not.toContain(COMMAND_INSTRUCTIONS)
  })

  it('is told nothing about a work folder in a session without one', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE], hasWorkDirectory: false })

    expect(readSystemText(scriptedModel)).not.toContain('work folder')
  })

  it('is told that commands run in cmd.exe on Windows', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE], platform: 'win32' })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify(COMMAND_INSTRUCTIONS + ' ' + CMD_SHELL_INSTRUCTIONS).slice(1, -1)
    )
  })

  it('is told that commands run in cmd.exe with the right to run commands alone', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['run-commands'],
      platform: 'win32'
    })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify(RUN_COMMANDS_INSTRUCTIONS + ' ' + CMD_SHELL_INSTRUCTIONS).slice(1, -1)
    )
  })

  it.each(['linux', 'darwin'] as const)(
    'is told nothing about the command shell on %s',
    async (platform) => {
      const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE], platform })

      expect(readSystemText(scriptedModel)).not.toContain('cmd.exe')
    }
  )

  it('is told nothing about the command shell without the right to run commands', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['read-files', 'write-files'],
      platform: 'win32'
    })

    expect(readSystemText(scriptedModel)).not.toContain('cmd.exe')
  })

  it('is told nothing about the command shell in a session without a work folder', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      hasWorkDirectory: false,
      platform: 'win32'
    })

    expect(readSystemText(scriptedModel)).not.toContain('cmd.exe')
  })

  it('is told that the work folder is a git repository', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      platform: 'linux',
      gitEntry: 'folder'
    })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify(COMMAND_INSTRUCTIONS + ' ' + GIT_REPOSITORY_INSTRUCTIONS).slice(1, -1)
    )
  })

  it('is told that the work folder is a git repository when it is a worktree', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      platform: 'linux',
      gitEntry: 'file'
    })

    expect(readSystemText(scriptedModel)).toContain(GIT_REPOSITORY_INSTRUCTIONS)
  })

  it('is told about git after the command shell', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      platform: 'win32',
      gitEntry: 'folder'
    })

    expect(readSystemText(scriptedModel)).toContain(
      JSON.stringify(CMD_SHELL_INSTRUCTIONS + ' ' + GIT_REPOSITORY_INSTRUCTIONS).slice(1, -1)
    )
  })

  it('is told nothing about git in a work folder that is not a git repository', async () => {
    const { scriptedModel } = await runWorkSession({ answers: [SAY_DONE] })

    expect(readSystemText(scriptedModel)).not.toContain('git repository')
  })

  it('is told nothing about git without the right to run commands', async () => {
    const { scriptedModel } = await runWorkSession({
      answers: [SAY_DONE],
      capabilities: ['read-files', 'write-files'],
      gitEntry: 'folder'
    })

    expect(readSystemText(scriptedModel)).not.toContain('git repository')
  })
})

describe('a reviewer in a session', () => {
  it('has the tools of its preset', async () => {
    const { scriptedModel } = await runReviewerSession([SAY_DONE])

    expect(scriptedModel.toolNamesByCall[0]).toEqual(
      expect.arrayContaining(['finish-document', 'submit-verdict'])
    )
  })

  it('submits its verdict after it has finished its findings', async () => {
    const { sessionDirectory, scriptedModel } = await runReviewerSession([
      WRITE_FINDINGS,
      FINISH_FINDINGS,
      SUBMIT_CHANGES_REQUIRED,
      SAY_DONE
    ])

    expect(scriptedModel.prompts[3]).toContainEqual(
      matchToolResult('submit-verdict', { isSubmitted: true, problems: [] })
    )
    expect(await readSessionVerdict(sessionDirectory)).toBe('changes-required')
  })

  it('submits its verdict in the step in which it finished its findings', async () => {
    const { sessionDirectory } = await runReviewerSession([
      WRITE_FINDINGS,
      {
        toolCalls: [
          { toolName: 'finish-document', input: { documentKind: 'findings' } },
          { toolName: 'submit-verdict', input: { verdict: 'changes-required' } }
        ]
      },
      SAY_DONE
    ])

    expect(await readSessionVerdict(sessionDirectory)).toBe('changes-required')
  })

  it('cannot submit a verdict by writing a file', async () => {
    const { sessionDirectory } = await runReviewerSession([
      WRITE_FINDINGS,
      FINISH_FINDINGS,
      {
        toolCalls: [
          {
            toolName: 'mastra_workspace_write_file',
            input: { path: '/documents/verdict', content: 'approved' }
          },
          {
            toolName: 'mastra_workspace_write_file',
            input: { path: '/documents/../verdict', content: 'approved' }
          }
        ]
      },
      SAY_DONE
    ])

    expect(await readSessionVerdict(sessionDirectory)).toBeNull()
  })

  it('learns that its findings are not finished when it submits its verdict too early', async () => {
    const { sessionDirectory, scriptedModel } = await runReviewerSession([
      WRITE_FINDINGS,
      SUBMIT_CHANGES_REQUIRED,
      SAY_DONE
    ])

    expect(scriptedModel.prompts[2]).toContainEqual(
      matchToolResult('submit-verdict', {
        isSubmitted: false,
        problems: [expect.stringContaining('"findings"')]
      })
    )
    expect(await readSessionVerdict(sessionDirectory)).toBeNull()
  })
})

describe('an agent in a session with given documents', () => {
  it('reads a document given to the session', async () => {
    const { scriptedModel } = await runGivenDocumentSession([
      {
        toolCalls: [
          { toolName: 'mastra_workspace_read_file', input: { path: '/given-documents/report.md' } }
        ]
      },
      SAY_DONE
    ])

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(GIVEN_REPORT_TEXT)
  })

  it('cannot change a document given to the session', async () => {
    const { sessionDirectory } = await runGivenDocumentSession([
      {
        toolCalls: [
          {
            toolName: 'mastra_workspace_write_file',
            input: { path: '/given-documents/report.md', content: 'A changed report.' }
          }
        ]
      },
      SAY_DONE
    ])

    expect(
      await readFile(join(resolveGivenDocumentsDirectory(sessionDirectory), 'report.md'), 'utf8')
    ).toBe(GIVEN_REPORT_TEXT)
  })
})

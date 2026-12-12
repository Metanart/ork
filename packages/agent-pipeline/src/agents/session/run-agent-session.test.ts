import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentPreset,
  type TAgentPresetBuildOptions
} from '@metanart/agent-pipeline-builder'

import {
  createScriptedModel,
  FINISH_HANDOVER,
  type TScriptedAnswer,
  type TScriptedModel,
  type TScriptedUsage,
  useTemporaryDirectories,
  WRITE_HANDOVER,
  writeFilledDocumentText
} from '@/test-fixtures'

import { createAgentFromPreset } from '../create-agent-from-preset.js'
import { resolveDocumentFilePath } from '../documents/session-document-paths.js'
import type { TGivenDocument } from '../given-documents/given-documents.types.js'

import { runAgentSession } from './run-agent-session.js'
import type { TAgentSessionOutcome } from './session.types.js'

const TASK = 'Add the function parseDuration.'
const NOTES_TEXT = 'The notes of the work folder.'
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
const READ_HANDOVER: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/documents/handover.md' } }]
}
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const SAY_DONE: TScriptedAnswer = { text: 'The work is done.' }
const GIVEN_DOCUMENTS_HEADER = 'Read these documents first:'
const TASK_DESCRIPTION = 'The task.'
const REPORT_DESCRIPTION = 'The report that the work step wrote in the previous round.'
const LIMIT_INSTRUCTIONS = [
  'The pipeline you work in has a limit on the money it spends.',
  'The cycle of the pipeline you work in has a limit on its rounds.'
]

const createTemporaryDirectory = useTemporaryDirectories()

type TSessionNotices = {
  readonly warningThresholdRatio?: number
  readonly reservedAgentStepCount?: number
}

type TSessionLimitOptions = {
  readonly 'token-count'?: number
  readonly duration?: number
  readonly 'tool-call-count'?: number
}

type TPresetOptions = {
  readonly agentStepLimit?: number | null
  readonly sessionLimits?: TSessionLimitOptions
  readonly repeatedAgentStepLimit?: number | null
  readonly notices?: TSessionNotices
  readonly buildOptions?: Partial<TAgentPresetBuildOptions>
  readonly modelEffort?: TAgentPreset['model']['effort']
}

type TRunOptions = TPresetOptions & {
  readonly answers: readonly TScriptedAnswer[]
  readonly hasWorkDirectory?: boolean
  readonly givenDocuments?: readonly TGivenDocument[]
  readonly givenDocumentInstructions?: string
  readonly limitInstructions?: readonly string[]
  readonly usage?: TScriptedUsage
  readonly tokenAllowance?: number
  readonly deadline?: number
  readonly agentStepDuration?: number
}

type TRun = {
  readonly outcome: TAgentSessionOutcome
  readonly scriptedModel: TScriptedModel
  readonly sessionDirectory: string
}

type TUserMessage = {
  readonly role: 'user'
  readonly content: readonly { readonly type: string; readonly text?: unknown }[]
}

function buildDeveloperPreset({
  agentStepLimit,
  repeatedAgentStepLimit,
  sessionLimits,
  notices: { warningThresholdRatio, reservedAgentStepCount } = {},
  buildOptions = {},
  modelEffort
}: TPresetOptions = {}): TAgentPreset {
  const hasSessionDefinition =
    agentStepLimit !== undefined ||
    repeatedAgentStepLimit !== undefined ||
    sessionLimits !== undefined
  const agentPreset = buildAgentPreset(
    {
      role: 'developer',
      ...(hasSessionDefinition
        ? {
            session: {
              limits: {
                ...sessionLimits,
                ...(agentStepLimit === undefined ? {} : { 'agent-step-count': agentStepLimit }),
                ...(repeatedAgentStepLimit === undefined
                  ? {}
                  : { 'repeated-agent-step-count': repeatedAgentStepLimit })
              },
              notices: {
                'warn-before-stop':
                  warningThresholdRatio === undefined
                    ? null
                    : { thresholdRatio: warningThresholdRatio },
                'write-handover':
                  reservedAgentStepCount === undefined ? null : { reservedAgentStepCount }
              }
            }
          }
        : {})
    },
    { modelNameByTier: { balanced: 'test-provider/test-model' }, ...buildOptions }
  )
  if (modelEffort === undefined) {
    return agentPreset
  }
  return { ...agentPreset, model: { ...agentPreset.model, effort: modelEffort } }
}

function readWarningText(
  agentPreset: TAgentPreset,
  limit:
    | 'agent-step-count'
    | 'repeated-agent-step-count'
    | 'token-count'
    | 'duration'
    | 'tool-call-count'
): string {
  const warningText =
    agentPreset.session.notices['warn-before-stop']?.instructionsBySessionLimit[limit]
  if (typeof warningText !== 'string') {
    throw new Error('The preset of the test has no text of its warning')
  }
  return warningText
}

function readStopText(agentPreset: TAgentPreset): string {
  const stopText = agentPreset.session.notices['write-handover']?.instructions
  if (typeof stopText !== 'string') {
    throw new Error('The preset of the test has no text of its stop notice')
  }
  return stopText
}

const NOTIFIED_STEP_LIMIT = 5
const NOTICES: TSessionNotices = { warningThresholdRatio: 0.7, reservedAgentStepCount: 2 }
const NOTIFIED_PRESET = buildDeveloperPreset({
  agentStepLimit: NOTIFIED_STEP_LIMIT,
  notices: NOTICES
})
const WARNING_TEXT = readWarningText(NOTIFIED_PRESET, 'agent-step-count')
const STOP_TEXT = readStopText(NOTIFIED_PRESET)

const REPEATED_STEP_LIMIT = 3
const REPEATED_STEP_NOTICES: TSessionNotices = {
  warningThresholdRatio: 0.7,
  reservedAgentStepCount: 2
}
const REPEATED_STEP_PRESET = buildDeveloperPreset({
  agentStepLimit: null,
  repeatedAgentStepLimit: REPEATED_STEP_LIMIT,
  notices: REPEATED_STEP_NOTICES
})
const REPEATED_STEP_WARNING_TEXT = readWarningText(
  REPEATED_STEP_PRESET,
  'repeated-agent-step-count'
)
const REPEATED_STEP_STOP_TEXT = readStopText(REPEATED_STEP_PRESET)

function hasRole(message: unknown): message is { readonly role: string } {
  return (
    typeof message === 'object' &&
    message !== null &&
    'role' in message &&
    typeof message.role === 'string'
  )
}

function isUserMessage(message: unknown): message is TUserMessage {
  return (
    hasRole(message) &&
    message.role === 'user' &&
    'content' in message &&
    Array.isArray(message.content)
  )
}

function readUserTexts(prompt: readonly unknown[] = []): string[] {
  return prompt
    .filter(isUserMessage)
    .flatMap((message) =>
      message.content.flatMap((part) =>
        part.type === 'text' && typeof part.text === 'string' ? [part.text] : []
      )
    )
}

function readConversationRoles(prompt: readonly unknown[] = []): string[] {
  return prompt
    .filter(hasRole)
    .map((message) => message.role)
    .filter((role) => role !== 'system')
}

function readSystemContents(prompt: readonly unknown[] = []): unknown[] {
  return prompt
    .filter(hasRole)
    .filter((message) => message.role === 'system')
    .map((message) => ('content' in message ? message.content : undefined))
}

async function writeGivenDocument(fileName: string, description: string): Promise<TGivenDocument> {
  const path = join(await createTemporaryDirectory(), fileName)
  await writeFile(path, 'The text of ' + fileName + '.')
  return { path, description }
}

async function runDeveloperSession({
  answers,
  hasWorkDirectory = false,
  givenDocuments,
  givenDocumentInstructions,
  limitInstructions,
  usage,
  tokenAllowance,
  deadline,
  agentStepDuration,
  ...presetOptions
}: TRunOptions): Promise<TRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const sessionDirectory = join(temporaryDirectory, 'tasks', 'session')
  const workDirectory = join(temporaryDirectory, 'work')
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const scriptedModel = createScriptedModel(answers, usage, agentStepDuration)
  const agentPreset = buildDeveloperPreset(presetOptions)
  const outcome = await runAgentSession({
    agent: createAgentFromPreset({
      agentPresetName: 'developer',
      agentPreset,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      resolveModel: () => scriptedModel.model
    }),
    agentPreset,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    task: TASK,
    sessionDirectory,
    ...(hasWorkDirectory ? { workDirectory } : {}),
    ...(givenDocuments === undefined ? {} : { givenDocuments }),
    ...(givenDocumentInstructions === undefined ? {} : { givenDocumentInstructions }),
    ...(limitInstructions === undefined ? {} : { limitInstructions }),
    ...(tokenAllowance === undefined ? {} : { tokenAllowance }),
    ...(deadline === undefined ? {} : { deadline })
  })
  return { outcome, scriptedModel, sessionDirectory }
}

async function runSessionWithRepeatedStepLimit(options: TRunOptions): Promise<TRun> {
  return runDeveloperSession({
    agentStepLimit: null,
    repeatedAgentStepLimit: REPEATED_STEP_LIMIT,
    notices: REPEATED_STEP_NOTICES,
    ...options
  })
}

function repeatAnswer(answer: TScriptedAnswer, count: number): TScriptedAnswer[] {
  return Array.from({ length: count }, () => answer)
}

function createReadHandoverLinesAnswer(lineCount: number): TScriptedAnswer {
  return {
    toolCalls: [
      {
        toolName: 'mastra_workspace_read_file',
        input: { path: '/documents/handover.md', limit: lineCount }
      }
    ]
  }
}

function createDifferentReadAnswers(count: number): TScriptedAnswer[] {
  return Array.from({ length: count }, (unusedAnswer, index) =>
    createReadHandoverLinesAnswer(index + 1)
  )
}

const READ_HANDOVER_START = createReadHandoverLinesAnswer(1)

const SESSION_STARTED_AT = '2026-12-12T09:00:00.000Z'
const AGENT_STEP_DURATION = 1000

function findTimeAfterAgentSteps(agentStepCount: number): number {
  return Date.parse(SESSION_STARTED_AT) + agentStepCount * AGENT_STEP_DURATION
}

describe('runAgentSession', () => {
  it('gives the task to the agent as its message', async () => {
    const { scriptedModel } = await runDeveloperSession({ answers: [SAY_DONE] })

    expect(scriptedModel.prompts[0]).toContainEqual(
      expect.objectContaining({
        role: 'user',
        content: [expect.objectContaining({ type: 'text', text: TASK })]
      })
    )
  })

  it('opens the documents of the agent before its first step', async () => {
    const { scriptedModel } = await runDeveloperSession({ answers: [READ_HANDOVER, SAY_DONE] })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain('## State of the work')
  })

  it('keeps the documents in the folder of the session', async () => {
    const { sessionDirectory } = await runDeveloperSession({ answers: [WRITE_REPORT, SAY_DONE] })

    expect(await readFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'utf8')).toBe(
      FILLED_REPORT_TEXT
    )
  })

  it('gives the work folder to the agent', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [READ_NOTES, SAY_DONE],
      hasWorkDirectory: true
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('gives no work folder to the agent when the session has none', async () => {
    const { scriptedModel } = await runDeveloperSession({ answers: [READ_NOTES, SAY_DONE] })

    expect(JSON.stringify(scriptedModel.prompts[1])).not.toContain(NOTES_TEXT)
  })

  it('gives the given documents to the agent', async () => {
    const givenReportPath = join(await createTemporaryDirectory(), 'report.md')
    await writeFile(givenReportPath, 'The report of another agent.')

    const { scriptedModel } = await runDeveloperSession({
      answers: [
        {
          toolCalls: [
            {
              toolName: 'mastra_workspace_read_file',
              input: { path: '/given-documents/report.md' }
            }
          ]
        },
        SAY_DONE
      ],
      givenDocuments: [{ path: givenReportPath, description: REPORT_DESCRIPTION }]
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain('The report of another agent.')
  })

  it('does not start the agent when a given document is not there', async () => {
    const missingPath = join(await createTemporaryDirectory(), 'report.md')
    const scriptedModel = createScriptedModel([SAY_DONE])
    const agentPreset = buildDeveloperPreset()

    const session = runAgentSession({
      agent: createAgentFromPreset({
        agentPresetName: 'developer',
        agentPreset,
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
        resolveModel: () => scriptedModel.model
      }),
      agentPreset,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      task: TASK,
      sessionDirectory: join(await createTemporaryDirectory(), 'session'),
      givenDocuments: [{ path: missingPath, description: REPORT_DESCRIPTION }]
    })

    await expect(session).rejects.toMatchObject({ code: 'GIVEN_DOCUMENT_MISSING' })
    expect(scriptedModel.prompts).toHaveLength(0)
  })

  it('names the documents that the agent finished', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [WRITE_REPORT, FINISH_REPORT, SAY_DONE]
    })

    expect(outcome.finishedDocumentKinds).toEqual(['report'])
  })

  it('carries out the tool calls of one step in their order', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [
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
      ]
    })

    expect(outcome.finishedDocumentKinds).toEqual(['report'])
  })

  it('names no document when the agent finished none', async () => {
    const { outcome } = await runDeveloperSession({ answers: [WRITE_REPORT, SAY_DONE] })

    expect(outcome.finishedDocumentKinds).toEqual([])
  })

  it('says that the agent ended the session when its last step is an answer', async () => {
    const { outcome } = await runDeveloperSession({ answers: [WRITE_REPORT, SAY_DONE] })

    expect(outcome.endReason).toBe('agent-ended')
  })

  it('counts the steps of the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [WRITE_REPORT, FINISH_REPORT, SAY_DONE]
    })

    expect(outcome.agentStepCount).toBe(3)
  })

  it('asks the model in every step to cache the prompt up to the end of the step', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [WRITE_REPORT, FINISH_REPORT, SAY_DONE]
    })

    expect(scriptedModel.providerOptionsByCall).toEqual(
      Array.from({ length: 3 }, () =>
        expect.objectContaining({
          anthropic: expect.objectContaining({ cacheControl: { type: 'ephemeral' } })
        })
      )
    )
  })

  it('asks the model in every step for the reasoning effort of the agent preset', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [WRITE_REPORT, FINISH_REPORT, SAY_DONE],
      modelEffort: 'high'
    })

    expect(scriptedModel.providerOptionsByCall).toEqual(
      Array.from({ length: 3 }, () =>
        expect.objectContaining({ anthropic: expect.objectContaining({ effort: 'high' }) })
      )
    )
  })

  it('leaves the reasoning effort to the provider when the agent preset names none', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [SAY_DONE],
      modelEffort: null
    })

    expect(scriptedModel.providerOptionsByCall).toEqual([
      expect.objectContaining({ anthropic: { cacheControl: { type: 'ephemeral' } } })
    ])
  })

  it('counts the tokens of all steps of the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [WRITE_REPORT, FINISH_REPORT, SAY_DONE]
    })

    expect({
      inputTokenCount: outcome.inputTokenCount,
      outputTokenCount: outcome.outputTokenCount
    }).toEqual({ inputTokenCount: 36, outputTokenCount: 15 })
  })

  it('counts all tokens that the model reports for the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [READ_HANDOVER, READ_HANDOVER, SAY_DONE],
      usage: { inputTokens: 12, outputTokens: 5, totalTokens: 20 }
    })

    expect(outcome.totalTokenCount).toBe(60)
  })

  it('counts the cached input tokens of all steps of the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [READ_HANDOVER, SAY_DONE],
      usage: { inputTokens: 12, outputTokens: 5, totalTokens: 17, cachedInputTokens: 8 }
    })

    expect(outcome.cachedInputTokenCount).toBe(16)
  })

  it('counts no cached input tokens when the model reports none', async () => {
    const { outcome } = await runDeveloperSession({ answers: [READ_HANDOVER, SAY_DONE] })

    expect(outcome.cachedInputTokenCount).toBe(0)
  })

  it('starts no step over the step limit of the preset', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 3
    })

    expect(scriptedModel.prompts).toHaveLength(3)
  })

  it('says that the step limit ended the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 3
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 3
    })
  })

  it('carries out the tool calls of the last step within the limit', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [WRITE_REPORT, FINISH_REPORT, READ_HANDOVER],
      agentStepLimit: 2
    })

    expect(outcome.finishedDocumentKinds).toEqual(['report'])
  })

  it('says that the agent ended the session when its answer is the last step within the limit', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [READ_HANDOVER, READ_HANDOVER, SAY_DONE],
      agentStepLimit: 3
    })

    expect(outcome.endReason).toBe('agent-ended')
  })

  it('names no verdict for a session without one', async () => {
    const { outcome } = await runDeveloperSession({ answers: [WRITE_REPORT, SAY_DONE] })

    expect(outcome.verdict).toBeNull()
  })

  it('names the verdict that the agent submitted', async () => {
    const agentPreset = buildAgentPreset(
      { role: 'reviewer' },
      { modelNameByTier: { strong: 'test-provider/test-model' } }
    )
    const scriptedModel = createScriptedModel([
      {
        toolCalls: [
          {
            toolName: 'mastra_workspace_write_file',
            input: {
              path: '/documents/findings.md',
              content: writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.findings)
            }
          }
        ]
      },
      { toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'findings' } }] },
      { toolCalls: [{ toolName: 'submit-verdict', input: { verdict: 'changes-required' } }] },
      SAY_DONE
    ])

    const outcome = await runAgentSession({
      agent: createAgentFromPreset({
        agentPresetName: 'reviewer',
        agentPreset,
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
        resolveModel: () => scriptedModel.model
      }),
      agentPreset,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      task: TASK,
      sessionDirectory: join(await createTemporaryDirectory(), 'session')
    })

    expect({
      verdict: outcome.verdict,
      finishedDocumentKinds: outcome.finishedDocumentKinds
    }).toEqual({ verdict: 'changes-required', finishedDocumentKinds: ['findings'] })
  })

  it('sets no step limit for a preset without one', async () => {
    const { scriptedModel, outcome } = await runDeveloperSession({
      answers: [...createDifferentReadAnswers(8), SAY_DONE],
      agentStepLimit: null
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 9,
      endReason: 'agent-ended'
    })
  })
})

describe('runAgentSession with a deadline', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(SESSION_STARTED_AT)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts no step after the step that ends at the deadline of the session', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(2)
    })

    expect(scriptedModel.prompts).toHaveLength(2)
  })

  it('says that the deadline ended the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(2)
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'deadline',
      agentStepCount: 2
    })
  })

  it('starts the next step while its steps end before the deadline of the session', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(2) + 1
    })

    expect(scriptedModel.prompts).toHaveLength(3)
  })

  it('says that the agent ended the session when its answer ends at the deadline', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [READ_HANDOVER, SAY_DONE],
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(2)
    })

    expect(outcome.endReason).toBe('agent-ended')
  })

  it('says that the step limit ended a session that reaches it at the step that ends at the deadline', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 2,
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(2)
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 2
    })
  })

  it('ends the reserved steps after the step limit at the deadline', async () => {
    const { outcome, scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 2,
      notices: { reservedAgentStepCount: 2 },
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(3)
    })

    expect({ promptCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      promptCount: 3,
      endReason: 'deadline'
    })
  })

  it('says that the deadline ended a session that reaches its token allowance at the step that ends at the deadline', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      tokenAllowance: 34,
      agentStepDuration: AGENT_STEP_DURATION,
      deadline: findTimeAfterAgentSteps(2)
    })

    expect(outcome.endReason).toBe('deadline')
  })
})

describe('runAgentSession with a token allowance', () => {
  it('starts no step after the step at which the tokens of the session reach its token allowance', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      tokenAllowance: 34
    })

    expect(scriptedModel.prompts).toHaveLength(2)
  })

  it('says that the token allowance ended the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      tokenAllowance: 34
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'token-allowance',
      agentStepCount: 2
    })
  })

  it('starts the next step while the tokens of the session stay below its token allowance', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      tokenAllowance: 35
    })

    expect(scriptedModel.prompts).toHaveLength(3)
  })

  it('counts all tokens that the model reports for a step toward the token allowance', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      usage: { inputTokens: 12, outputTokens: 5, totalTokens: 20 },
      tokenAllowance: 40
    })

    expect(scriptedModel.prompts).toHaveLength(2)
  })

  it('says that the agent ended the session when its answer reaches the token allowance', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [READ_HANDOVER, SAY_DONE],
      tokenAllowance: 34
    })

    expect(outcome.endReason).toBe('agent-ended')
  })

  it('says that the token allowance ended a session that reaches it before the step limit', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 3,
      tokenAllowance: 34
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'token-allowance',
      agentStepCount: 2
    })
  })

  it('says that the step limit ended a session that reaches it before the token allowance', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 2,
      tokenAllowance: 51
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 2
    })
  })

  it('says that the step limit ended a session that reaches it at the same step as the token allowance', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 2,
      tokenAllowance: 34
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 2
    })
  })

  it('ends the reserved steps after the step limit at the token allowance', async () => {
    const { outcome, scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 2,
      notices: { reservedAgentStepCount: 2 },
      tokenAllowance: 51
    })

    expect({ promptCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      promptCount: 3,
      endReason: 'token-allowance'
    })
  })
})

describe('runAgentSession with given documents and limit texts', () => {
  it('lists the given documents with their descriptions after the instructions of the agent and the text that leads them in', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [SAY_DONE],
      givenDocuments: [await writeGivenDocument('report.md', REPORT_DESCRIPTION)],
      givenDocumentInstructions: GIVEN_DOCUMENTS_HEADER
    })

    const [agentInstructions, ...laterSystemContents] = readSystemContents(scriptedModel.prompts[0])

    expect({ agentInstructions, laterSystemContents }).toEqual({
      agentInstructions: expect.not.stringContaining('/given-documents/'),
      laterSystemContents: expect.arrayContaining([
        GIVEN_DOCUMENTS_HEADER + '\n- /given-documents/report.md: ' + REPORT_DESCRIPTION
      ])
    })
  })

  it('lists the given documents without a text that leads them in when the session gets none', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [SAY_DONE],
      givenDocuments: [await writeGivenDocument('report.md', REPORT_DESCRIPTION)]
    })

    expect(readSystemContents(scriptedModel.prompts[0])).toContainEqual(
      '- /given-documents/report.md: ' + REPORT_DESCRIPTION
    )
  })

  it('lists the given documents in the order in which the session got them', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [SAY_DONE],
      givenDocuments: [
        await writeGivenDocument('task.md', TASK_DESCRIPTION),
        await writeGivenDocument('report.md', REPORT_DESCRIPTION)
      ],
      givenDocumentInstructions: GIVEN_DOCUMENTS_HEADER
    })

    expect(readSystemContents(scriptedModel.prompts[0])).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/task.md: ' +
        TASK_DESCRIPTION +
        '\n- /given-documents/report.md: ' +
        REPORT_DESCRIPTION
    )
  })

  it('gives the agent the limit texts after its given documents', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [SAY_DONE],
      givenDocuments: [await writeGivenDocument('report.md', REPORT_DESCRIPTION)],
      givenDocumentInstructions: GIVEN_DOCUMENTS_HEADER,
      limitInstructions: LIMIT_INSTRUCTIONS
    })

    expect(readSystemContents(scriptedModel.prompts[0])).toContainEqual(
      GIVEN_DOCUMENTS_HEADER +
        '\n- /given-documents/report.md: ' +
        REPORT_DESCRIPTION +
        '\n\n' +
        LIMIT_INSTRUCTIONS.join('\n\n')
    )
  })

  it('gives the agent the limit texts after its instructions in a session without given documents', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: [SAY_DONE],
      limitInstructions: LIMIT_INSTRUCTIONS
    })

    expect(readSystemContents(scriptedModel.prompts[0]).slice(1)).toContainEqual(
      LIMIT_INSTRUCTIONS.join('\n\n')
    )
  })

  it('sends no empty instructions in a session without given documents and limit texts', async () => {
    const { scriptedModel } = await runDeveloperSession({ answers: [SAY_DONE] })

    expect(readSystemContents(scriptedModel.prompts[0])).not.toContainEqual('')
  })
})

describe('runAgentSession with a warning before the stop', () => {
  it('warns the agent when the count of its steps reaches the threshold', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(readUserTexts(scriptedModel.prompts[3])).toEqual([TASK, WARNING_TEXT])
  })

  it('does not warn the agent before the threshold', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(readUserTexts(scriptedModel.prompts[2])).toEqual([TASK])
  })

  it('warns the agent once', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(readUserTexts(scriptedModel.prompts[4])).toEqual([TASK, WARNING_TEXT])
  })

  it('keeps the warning at its place in the conversation', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(readConversationRoles(scriptedModel.prompts[4])).toEqual([
      'user',
      'assistant',
      'tool',
      'assistant',
      'tool',
      'assistant',
      'tool',
      'user',
      'assistant',
      'tool'
    ])
  })

  it('warns an agent whose stop notice is off', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: { warningThresholdRatio: 0.7 }
    })

    expect(readUserTexts(scriptedModel.prompts[3])).toEqual([TASK, WARNING_TEXT])
  })

  it('sends the warning and the stop notice that fall on one step', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: { warningThresholdRatio: 1, reservedAgentStepCount: 2 }
    })

    expect(readUserTexts(scriptedModel.prompts[5])).toEqual([TASK, WARNING_TEXT, STOP_TEXT])
  })

  it('does not warn an agent whose warning is off', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: { reservedAgentStepCount: 2 }
    })

    expect(readUserTexts(scriptedModel.prompts[3])).toEqual([TASK])
  })

  it('does not warn an agent whose warning has no text', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(4),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES,
      buildOptions: { sessionStopEffectInstructions: { 'end-after-agent-step': null } }
    })

    expect(readUserTexts(scriptedModel.prompts[3])).toEqual([TASK])
  })
})

describe('runAgentSession with a stop notice', () => {
  it('tells the agent that its session is stopped when the count of its steps reaches the limit', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(readUserTexts(scriptedModel.prompts[5])).toEqual([TASK, WARNING_TEXT, STOP_TEXT])
  })

  it('does not tell the agent that its session is stopped before the limit', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: { reservedAgentStepCount: 2 }
    })

    expect(readUserTexts(scriptedModel.prompts[4])).toEqual([TASK])
  })

  it('gives the stopped agent its reserved steps over the limit', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(12),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(scriptedModel.prompts).toHaveLength(7)
  })

  it('keeps the stop notice at its place in the conversation', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(12),
      agentStepLimit: 2,
      notices: { reservedAgentStepCount: 2 }
    })

    expect(readConversationRoles(scriptedModel.prompts[3])).toEqual([
      'user',
      'assistant',
      'tool',
      'assistant',
      'tool',
      'user',
      'assistant',
      'tool'
    ])
  })

  it('says that the step limit ended the session when the agent ends within its reserved steps', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [...createDifferentReadAnswers(5), SAY_DONE],
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 6
    })
  })

  it('says that the step limit ended the session when the reserved steps run out', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(12),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 7
    })
  })

  it('names the documents that the agent finished in its reserved steps', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [...createDifferentReadAnswers(5), WRITE_HANDOVER, FINISH_HANDOVER, SAY_DONE],
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect(outcome.finishedDocumentKinds).toEqual(['handover'])
  })

  it('does not stop an agent that ends its session at the limit', async () => {
    const { scriptedModel, outcome } = await runDeveloperSession({
      answers: [...createDifferentReadAnswers(4), SAY_DONE],
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 5,
      endReason: 'agent-ended'
    })
  })

  it('gives no reserved steps to an agent whose stop notice has no text', async () => {
    const { scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(12),
      agentStepLimit: NOTIFIED_STEP_LIMIT,
      notices: NOTICES,
      buildOptions: { sessionNoticeInstructions: { 'write-handover': null } }
    })

    expect(scriptedModel.prompts).toHaveLength(5)
  })

  it('does not stop an agent without a step limit whose stop notice is on', async () => {
    const { scriptedModel, outcome } = await runDeveloperSession({
      answers: [...createDifferentReadAnswers(8), SAY_DONE],
      agentStepLimit: null,
      notices: { reservedAgentStepCount: 2 }
    })

    expect({
      userTexts: readUserTexts(scriptedModel.prompts[8]),
      endReason: outcome.endReason
    }).toEqual({ userTexts: [TASK], endReason: 'agent-ended' })
  })
})

describe('runAgentSession with a limit on the same steps in a row', () => {
  it('warns the agent when its same steps in a row reach the threshold', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 3)
    })

    expect(readUserTexts(scriptedModel.prompts[2])).toEqual([TASK, REPEATED_STEP_WARNING_TEXT])
  })

  it('does not warn the agent before its same steps in a row reach the threshold', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 3)
    })

    expect(readUserTexts(scriptedModel.prompts[1])).toEqual([TASK])
  })

  it('tells the agent that its session is stopped when its same steps in a row reach the limit', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 4)
    })

    expect(readUserTexts(scriptedModel.prompts[3])).toEqual([
      TASK,
      REPEATED_STEP_WARNING_TEXT,
      REPEATED_STEP_STOP_TEXT
    ])
  })

  it('gives the agent that its same steps stopped its reserved steps', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 12)
    })

    expect(scriptedModel.prompts).toHaveLength(5)
  })

  it('says that the same steps in a row ended the session when the reserved steps run out', async () => {
    const { outcome } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 12)
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'repeated-agent-step-limit',
      agentStepCount: 5
    })
  })

  it('says that the same steps in a row ended the session when the agent ends within its reserved steps', async () => {
    const { outcome } = await runSessionWithRepeatedStepLimit({
      answers: [...repeatAnswer(READ_HANDOVER, 3), SAY_DONE]
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'repeated-agent-step-limit',
      agentStepCount: 4
    })
  })

  it('names the documents that the agent finished in its reserved steps after its same steps', async () => {
    const { outcome } = await runSessionWithRepeatedStepLimit({
      answers: [...repeatAnswer(READ_HANDOVER, 3), WRITE_HANDOVER, FINISH_HANDOVER]
    })

    expect(outcome.finishedDocumentKinds).toEqual(['handover'])
  })

  it('starts the count of the same steps again after a step that differs', async () => {
    const { scriptedModel, outcome } = await runSessionWithRepeatedStepLimit({
      answers: [
        READ_HANDOVER,
        READ_HANDOVER,
        READ_HANDOVER_START,
        READ_HANDOVER,
        READ_HANDOVER,
        SAY_DONE
      ]
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 6,
      endReason: 'agent-ended'
    })
  })

  it('warns the agent every time its same steps in a row reach the threshold', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: [
        READ_HANDOVER,
        READ_HANDOVER,
        READ_HANDOVER_START,
        READ_HANDOVER,
        READ_HANDOVER,
        SAY_DONE
      ]
    })

    expect(readUserTexts(scriptedModel.prompts[5])).toEqual([
      TASK,
      REPEATED_STEP_WARNING_TEXT,
      REPEATED_STEP_WARNING_TEXT
    ])
  })

  it('does not take calls of one tool with other inputs for the same steps', async () => {
    const { scriptedModel, outcome } = await runSessionWithRepeatedStepLimit({
      answers: [...createDifferentReadAnswers(4), SAY_DONE]
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 5,
      endReason: 'agent-ended'
    })
  })

  it('ends the session right after its same steps reach the limit when the stop notice is off', async () => {
    const { scriptedModel, outcome } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 12),
      notices: { warningThresholdRatio: 0.7 }
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 3,
      endReason: 'repeated-agent-step-limit'
    })
  })

  it('does not count the same steps for a preset without the limit', async () => {
    const { scriptedModel, outcome } = await runSessionWithRepeatedStepLimit({
      answers: [...repeatAnswer(READ_HANDOVER, 5), SAY_DONE],
      repeatedAgentStepLimit: null
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 6,
      endReason: 'agent-ended'
    })
  })

  it('gives one reserve to a session that the step limit reaches after its same steps stopped it', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 12),
      agentStepLimit: 4,
      notices: { warningThresholdRatio: 1, reservedAgentStepCount: 2 }
    })

    expect(scriptedModel.prompts).toHaveLength(5)
  })

  it('sends the notices of a stop once, at the stop', async () => {
    const { scriptedModel } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 12),
      agentStepLimit: 4,
      notices: { warningThresholdRatio: 1, reservedAgentStepCount: 2 }
    })

    expect([
      readUserTexts(scriptedModel.prompts[3]),
      readUserTexts(scriptedModel.prompts[4])
    ]).toEqual([
      [TASK, REPEATED_STEP_WARNING_TEXT, REPEATED_STEP_STOP_TEXT],
      [TASK, REPEATED_STEP_WARNING_TEXT, REPEATED_STEP_STOP_TEXT]
    ])
  })

  it('names the step limit as the end of a session that both limits stop at one step', async () => {
    const { outcome } = await runSessionWithRepeatedStepLimit({
      answers: repeatAnswer(READ_HANDOVER, 6),
      agentStepLimit: 3,
      notices: {}
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'agent-step-limit',
      agentStepCount: 3
    })
  })
})

describe('runAgentSession with limits on its tokens, its duration and its tool calls', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(SESSION_STARTED_AT)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    { sessionLimits: { 'token-count': 34 }, endReason: 'token-limit' },
    { sessionLimits: { duration: 2 * AGENT_STEP_DURATION }, endReason: 'duration-limit' },
    { sessionLimits: { 'tool-call-count': 2 }, endReason: 'tool-call-limit' }
  ] as const)(
    'ends the session with $endReason after the step at which it reaches the limit',
    async ({ sessionLimits, endReason }) => {
      const { outcome, scriptedModel } = await runDeveloperSession({
        answers: createDifferentReadAnswers(6),
        agentStepDuration: AGENT_STEP_DURATION,
        sessionLimits
      })

      expect({
        endReason: outcome.endReason,
        agentStepCount: outcome.agentStepCount,
        promptCount: scriptedModel.prompts.length
      }).toEqual({ endReason, agentStepCount: 2, promptCount: 2 })
    }
  )

  it('starts the next step while the tokens of the session stay below its token count', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      sessionLimits: { 'token-count': 35 }
    })

    expect({ endReason: outcome.endReason, agentStepCount: outcome.agentStepCount }).toEqual({
      endReason: 'token-limit',
      agentStepCount: 3
    })
  })

  it('says that the agent ended the session when its answer reaches the token count', async () => {
    const { outcome } = await runDeveloperSession({
      answers: [READ_HANDOVER, SAY_DONE],
      sessionLimits: { 'token-count': 34 }
    })

    expect(outcome.endReason).toBe('agent-ended')
  })

  it('gives the agent that a limit of its session stopped the stop notice and its reserved steps', async () => {
    const presetOptions = {
      sessionLimits: { 'tool-call-count': 2 },
      notices: { reservedAgentStepCount: 2 }
    } as const
    const { outcome, scriptedModel } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      ...presetOptions
    })

    expect({
      endReason: outcome.endReason,
      promptCount: scriptedModel.prompts.length,
      userTextsAfterStop: readUserTexts(scriptedModel.prompts[2])
    }).toEqual({
      endReason: 'tool-call-limit',
      promptCount: 4,
      userTextsAfterStop: [TASK, readStopText(buildDeveloperPreset(presetOptions))]
    })
  })

  it.each([
    { limit: 'token-count', sessionLimits: { 'token-count': 68 } },
    { limit: 'duration', sessionLimits: { duration: 4 * AGENT_STEP_DURATION } },
    { limit: 'tool-call-count', sessionLimits: { 'tool-call-count': 4 } }
  ] as const)(
    'warns the agent once when the usage of its session reaches the threshold of the $limit',
    async ({ limit, sessionLimits }) => {
      const presetOptions = {
        repeatedAgentStepLimit: null,
        sessionLimits,
        notices: { warningThresholdRatio: 0.5 }
      } as const
      const warningText = readWarningText(buildDeveloperPreset(presetOptions), limit)
      const { scriptedModel } = await runDeveloperSession({
        answers: createDifferentReadAnswers(6),
        agentStepDuration: AGENT_STEP_DURATION,
        ...presetOptions
      })

      expect(scriptedModel.prompts.map((prompt) => readUserTexts(prompt))).toEqual([
        [TASK],
        [TASK],
        [TASK, warningText],
        [TASK, warningText]
      ])
    }
  )

  it('names the step limit as the end of a session that the step limit and the token count stop at one step', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      agentStepLimit: 2,
      sessionLimits: { 'token-count': 34 }
    })

    expect(outcome.endReason).toBe('agent-step-limit')
  })

  it('names the token count of the session as the end of a session that it and the token allowance stop at one step', async () => {
    const { outcome } = await runDeveloperSession({
      answers: createDifferentReadAnswers(6),
      sessionLimits: { 'token-count': 34 },
      tokenAllowance: 34
    })

    expect(outcome.endReason).toBe('token-limit')
  })
})

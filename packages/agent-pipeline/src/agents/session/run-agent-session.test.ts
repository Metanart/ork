import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentPreset
} from '@metanart/agent-pipeline-builder'

import {
  createScriptedModel,
  type TScriptedAnswer,
  type TScriptedModel,
  type TScriptedUsage,
  useTemporaryDirectories,
  writeFilledDocumentText
} from '@/test-fixtures'

import { createAgentFromPreset } from '../create-agent-from-preset.js'
import { resolveDocumentFilePath } from '../documents/session-document-paths.js'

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

const createTemporaryDirectory = useTemporaryDirectories()

type TRunOptions = {
  readonly answers: readonly TScriptedAnswer[]
  readonly agentStepLimit?: number | null
  readonly hasWorkDirectory?: boolean
  readonly givenDocumentPaths?: readonly string[]
  readonly usage?: TScriptedUsage
}

type TRun = {
  readonly outcome: TAgentSessionOutcome
  readonly scriptedModel: TScriptedModel
  readonly sessionDirectory: string
}

function buildDeveloperPreset(agentStepLimit: number | null | undefined): TAgentPreset {
  return buildAgentPreset(
    {
      role: 'developer',
      ...(agentStepLimit === undefined
        ? {}
        : {
            session: {
              limits: { 'agent-step-count': agentStepLimit },
              notices: { 'warn-before-stop': null }
            }
          })
    },
    { modelNameByTier: { balanced: 'test-provider/test-model' } }
  )
}

async function runDeveloperSession({
  answers,
  agentStepLimit,
  hasWorkDirectory = false,
  givenDocumentPaths,
  usage
}: TRunOptions): Promise<TRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const sessionDirectory = join(temporaryDirectory, 'tasks', 'session')
  const workDirectory = join(temporaryDirectory, 'work')
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const scriptedModel = createScriptedModel(answers, usage)
  const agentPreset = buildDeveloperPreset(agentStepLimit)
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
    ...(givenDocumentPaths === undefined ? {} : { givenDocumentPaths })
  })
  return { outcome, scriptedModel, sessionDirectory }
}

function repeatAnswer(answer: TScriptedAnswer, count: number): TScriptedAnswer[] {
  return Array.from({ length: count }, () => answer)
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
      givenDocumentPaths: [givenReportPath]
    })

    expect(JSON.stringify(scriptedModel.prompts[1])).toContain('The report of another agent.')
  })

  it('does not start the agent when a given document is not there', async () => {
    const missingPath = join(await createTemporaryDirectory(), 'report.md')
    const scriptedModel = createScriptedModel([SAY_DONE])
    const agentPreset = buildDeveloperPreset(undefined)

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
      givenDocumentPaths: [missingPath]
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
      answers: repeatAnswer(READ_HANDOVER, 6),
      agentStepLimit: 3
    })

    expect(scriptedModel.prompts).toHaveLength(3)
  })

  it('says that the step limit ended the session', async () => {
    const { outcome } = await runDeveloperSession({
      answers: repeatAnswer(READ_HANDOVER, 6),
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
      answers: [...repeatAnswer(READ_HANDOVER, 8), SAY_DONE],
      agentStepLimit: null
    })

    expect({ modelCallCount: scriptedModel.prompts.length, endReason: outcome.endReason }).toEqual({
      modelCallCount: 9,
      endReason: 'agent-ended'
    })
  })
})

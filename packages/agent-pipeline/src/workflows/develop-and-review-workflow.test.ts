import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { createLimitReminderProcessor, createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { openTaskFolder, readTaskJournal } from '@/tasks'
import { HANDOVER_TEXT, REPORT_TEXT, REVIEW_TEXT } from '@/test/fixtures/contract-file-texts.js'
import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import {
  createScriptedModel,
  type IScriptedToolCall,
  type TScriptedReply
} from '@/test/fixtures/scripted-model.js'
import { resolveSessionWorkspace } from '@/workspaces'

import { createDevelopAndReviewWorkflow } from './develop-and-review-workflow.js'

type TSpecialty = 'logic' | 'ui' | 'database'

interface IWorkflowRunOptions {
  readonly developerReplies?: readonly TScriptedReply[]
  readonly reviewerReplies?: readonly TScriptedReply[]
  readonly specialty?: TSpecialty
  readonly maxDeveloperSessions?: number
  readonly maxTaskSessions?: number
  readonly maxTokenCount?: number
  readonly reviewerMaxTokenCount?: number
  readonly developerAbortSignal?: AbortSignal
  readonly reviewerAbortSignal?: AbortSignal
  readonly taskId?: string
  readonly rulesDirectory?: string
  readonly targetPaths?: readonly string[]
}

interface IWorkflowRun {
  status: string
  output: unknown
  error: unknown
  developerPromptsBySpecialty: Record<TSpecialty, string[]>
  reviewerPromptsBySpecialty: Record<TSpecialty, string[]>
}

const TASK = 'Write a sum function.'
const TASK_ID = 'sum-function'

function writeFileCall(path: string, content: string): IScriptedToolCall {
  return { toolName: 'mastra_workspace_write_file', toolInput: { path, content } }
}

function readFileCall(path: string): IScriptedToolCall {
  return { toolName: 'mastra_workspace_read_file', toolInput: { path } }
}

const writeReport = writeFileCall('/session/report.md', REPORT_TEXT)
const writeHandover = writeFileCall('/session/handover.md', HANDOVER_TEXT)
const writeReview = writeFileCall('/session/review.md', REVIEW_TEXT)
const doneReply = JSON.stringify({ status: 'done' })
const handoverReply = JSON.stringify({ status: 'handover' })
const approveReply = JSON.stringify({ verdict: 'approve' })
const changeRequestReply = JSON.stringify({ verdict: 'request-changes' })

function createExpiredSignal(): AbortSignal {
  return AbortSignal.abort(new DOMException('The session ran out of time', 'TimeoutError'))
}

const developerSession: readonly TScriptedReply[] = [writeReport, doneReply]
const handoverSession: readonly TScriptedReply[] = [writeHandover, handoverReply]
const approval: readonly TScriptedReply[] = [writeReview, approveReply]
const changeRequest: readonly TScriptedReply[] = [writeReview, changeRequestReply]

let tasksDirectory: string

beforeEach(async () => {
  tasksDirectory = await mkdtemp(join(tmpdir(), 'develop-and-review-'))
})

afterEach(async () => {
  await rm(tasksDirectory, { recursive: true, force: true })
})

function selectFirstPromptsOfSessions(prompts: readonly string[]): string[] {
  return prompts.filter((_prompt, index) => index % 2 === 0)
}

function createDeveloperAgent(
  specialty: TSpecialty,
  replies: readonly TScriptedReply[],
  receivedPrompts: string[],
  maxTokenCount: number,
  abortSignal: AbortSignal | undefined
): Agent {
  return new Agent({
    id: `${specialty}-developer-agent`,
    name: `${specialty} developer`,
    instructions: withProjectRules('Do the task.'),
    model: createScriptedModel(replies, receivedPrompts),
    tools: { noteTool },
    workspace: resolveSessionWorkspace('read-write'),
    inputProcessors: [
      createLimitReminderProcessor({
        reminderStepNumber: 9,
        reminderTokenCount: 10_000,
        reminderElapsedMilliseconds: 3_600_000,
        reminder: 'Wrap up.'
      }),
      createTokenLimitProcessor({ maxTokenCount })
    ],
    defaultOptions: { maxSteps: 3, ...(abortSignal ? { abortSignal } : {}) }
  })
}

function createReviewerAgent(
  specialty: TSpecialty,
  replies: readonly TScriptedReply[],
  receivedPrompts: string[],
  maxTokenCount: number,
  abortSignal: AbortSignal | undefined
): Agent {
  return new Agent({
    id: `${specialty}-reviewer-agent`,
    name: `${specialty} reviewer`,
    instructions: withProjectRules('Review the work.'),
    model: createScriptedModel(replies, receivedPrompts),
    workspace: resolveSessionWorkspace('read-only'),
    inputProcessors: [createTokenLimitProcessor({ maxTokenCount })],
    defaultOptions: { maxSteps: 3, ...(abortSignal ? { abortSignal } : {}) }
  })
}

async function runWorkflow({
  developerReplies = developerSession,
  reviewerReplies = approval,
  specialty = 'logic',
  maxDeveloperSessions = 3,
  maxTaskSessions = 10,
  maxTokenCount = 10_000,
  reviewerMaxTokenCount = 10_000,
  developerAbortSignal,
  reviewerAbortSignal,
  taskId = TASK_ID,
  rulesDirectory,
  targetPaths = ['packages/agent-pipeline']
}: IWorkflowRunOptions = {}): Promise<IWorkflowRun> {
  const developerPromptsBySpecialty: Record<TSpecialty, string[]> = {
    logic: [],
    ui: [],
    database: []
  }
  const reviewerPromptsBySpecialty: Record<TSpecialty, string[]> = {
    logic: [],
    ui: [],
    database: []
  }
  const createDeveloper = (agentSpecialty: TSpecialty) =>
    createDeveloperAgent(
      agentSpecialty,
      developerReplies,
      developerPromptsBySpecialty[agentSpecialty],
      maxTokenCount,
      developerAbortSignal
    )
  const createReviewer = (agentSpecialty: TSpecialty) =>
    createReviewerAgent(
      agentSpecialty,
      reviewerReplies,
      reviewerPromptsBySpecialty[agentSpecialty],
      reviewerMaxTokenCount,
      reviewerAbortSignal
    )
  const workflow = createDevelopAndReviewWorkflow({
    developerAgentsBySpecialty: {
      logic: createDeveloper('logic'),
      ui: createDeveloper('ui'),
      database: createDeveloper('database')
    },
    reviewerAgentsBySpecialty: {
      logic: createReviewer('logic'),
      ui: createReviewer('ui'),
      database: createReviewer('database')
    },
    tasksDirectory,
    maxReviewRounds: 2,
    maxDeveloperSessions,
    maxTaskSessions,
    ...(rulesDirectory ? { rulesDirectory } : {})
  })
  const run = await workflow.createRun()
  const result = await run.start({
    inputData: { taskId, task: TASK, specialty, targetPaths: [...targetPaths] }
  })
  return {
    status: result.status,
    output: result.status === 'success' ? result.result : undefined,
    error: result.status === 'failed' ? result.error : undefined,
    developerPromptsBySpecialty,
    reviewerPromptsBySpecialty
  }
}

async function readJournal() {
  const taskFolder = await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK })
  return readTaskJournal(taskFolder)
}

describe('createDevelopAndReviewWorkflow', () => {
  it('finishes after one round when the reviewer approves', async () => {
    const { status, output } = await runWorkflow()

    expect(status).toBe('success')
    expect(output).toEqual({
      taskId: TASK_ID,
      taskDirectory: join(tasksDirectory, TASK_ID),
      specialty: 'logic',
      round: 1,
      developerSessionCount: 1,
      verdict: 'approve',
      reviewPath: 'sessions/002-logic-reviewer-agent/review.md'
    })
  })

  it('gives the developer and the reviewer the project rules for the target paths of the task', async () => {
    const rulesDirectory = join(tasksDirectory, 'rules')
    await mkdir(rulesDirectory)
    await writeFile(join(rulesDirectory, 'general-rules.md'), '# General rule')
    await writeFile(
      join(rulesDirectory, 'node-rules.md'),
      "---\npaths:\n  - 'packages/agent-pipeline/**'\n---\n\n# Node rule"
    )
    await writeFile(
      join(rulesDirectory, 'web-rules.md'),
      "---\npaths:\n  - 'apps/client/**'\n---\n\n# Web rule"
    )

    const { developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow({
      rulesDirectory,
      targetPaths: ['packages/agent-pipeline']
    })

    for (const prompt of [
      developerPromptsBySpecialty.logic[0],
      reviewerPromptsBySpecialty.logic[0]
    ]) {
      expect(prompt).toContain('# General rule')
      expect(prompt).toContain('# Node rule')
      expect(prompt).not.toContain('# Web rule')
    }
  })

  it('gives the agents no project rules without a folder of rules', async () => {
    const { developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow()

    expect(developerPromptsBySpecialty.logic[0]).not.toContain('Rules of the project')
    expect(reviewerPromptsBySpecialty.logic[0]).not.toContain('Rules of the project')
  })

  it('writes the task into the task folder', async () => {
    await runWorkflow()

    const task = await readFile(join(tasksDirectory, TASK_ID, 'task', 'task.md'), 'utf8')
    expect(task).toBe(TASK)
  })

  it('gives the developer the path of the task instead of its text', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow()

    expect(developerPromptsBySpecialty.logic[0]).toContain('/task/task.md')
    expect(developerPromptsBySpecialty.logic[0]).not.toContain(TASK)
  })

  it('names the file of the developer report and of the handover', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow()

    expect(developerPromptsBySpecialty.logic[0]).toContain('/session/report.md')
    expect(developerPromptsBySpecialty.logic[0]).toContain('/session/handover.md')
  })

  it.each([
    { specialty: 'logic', idleSpecialties: ['ui', 'database'] },
    { specialty: 'ui', idleSpecialties: ['logic', 'database'] },
    { specialty: 'database', idleSpecialties: ['logic', 'ui'] }
  ] as const)(
    'gives the task only to the developer and the reviewer of the $specialty specialty when the input names it',
    async ({ specialty, idleSpecialties }) => {
      const { output, developerPromptsBySpecialty, reviewerPromptsBySpecialty } = await runWorkflow(
        { specialty }
      )

      expect(output).toMatchObject({ specialty })
      expect(developerPromptsBySpecialty[specialty]).not.toHaveLength(0)
      expect(reviewerPromptsBySpecialty[specialty]).not.toHaveLength(0)
      for (const idleSpecialty of idleSpecialties) {
        expect(developerPromptsBySpecialty[idleSpecialty]).toHaveLength(0)
        expect(reviewerPromptsBySpecialty[idleSpecialty]).toHaveLength(0)
      }
    }
  )

  it('gives the reviewer the path of the developer report and names the file of the review', async () => {
    const { reviewerPromptsBySpecialty } = await runWorkflow()

    expect(reviewerPromptsBySpecialty.logic[0]).toContain('/task/task.md')
    expect(reviewerPromptsBySpecialty.logic[0]).toContain('/report/report.md')
    expect(reviewerPromptsBySpecialty.logic[0]).toContain('/session/review.md')
  })

  it('shows the reviewer the report of the last developer session', async () => {
    const { reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...handoverSession, ...developerSession],
      reviewerReplies: [readFileCall('/report/report.md'), ...approval]
    })

    expect(reviewerPromptsBySpecialty.logic[1]).toContain('## Decisions')
  })

  it('does not show the reviewer the files of the earlier sessions', async () => {
    const { reviewerPromptsBySpecialty } = await runWorkflow({
      reviewerReplies: [readFileCall('/sessions/001-logic-developer-agent/report.md'), ...approval]
    })

    expect(reviewerPromptsBySpecialty.logic[1]).not.toContain('## Decisions')
  })

  it('lets the developer of the next round read the review', async () => {
    const reviewPath = '/sessions/002-logic-reviewer-agent/review.md'
    const { developerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...developerSession, readFileCall(reviewPath), ...developerSession],
      reviewerReplies: [...changeRequest, ...approval]
    })

    expect(developerPromptsBySpecialty.logic[3]).toContain('sum.ts has no test for negatives.')
  })

  it('runs another round when the reviewer requests changes', async () => {
    const { output, developerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...developerSession, ...developerSession],
      reviewerReplies: [...changeRequest, ...approval]
    })

    expect(output).toMatchObject({
      round: 2,
      verdict: 'approve',
      reviewPath: 'sessions/004-logic-reviewer-agent/review.md'
    })
    expect(selectFirstPromptsOfSessions(developerPromptsBySpecialty.logic)).toHaveLength(2)
  })

  it('gives the developer of the next round the path of the review', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...developerSession, ...developerSession],
      reviewerReplies: [...changeRequest, ...approval]
    })

    const [firstSession, secondSession] = selectFirstPromptsOfSessions(
      developerPromptsBySpecialty.logic
    )
    const reviewPath = '/sessions/002-logic-reviewer-agent/review.md'
    expect(firstSession).not.toContain(reviewPath)
    expect(secondSession).toContain(reviewPath)
  })

  it('stops at the limit of review rounds when the reviewer keeps requesting changes', async () => {
    const { status, output } = await runWorkflow({
      developerReplies: [...developerSession, ...developerSession],
      reviewerReplies: [...changeRequest, ...changeRequest]
    })

    expect(status).toBe('success')
    expect(output).toMatchObject({ round: 2, verdict: 'request-changes' })
  })

  it('starts another developer session when the developer hands the task over', async () => {
    const { output, reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...handoverSession, ...developerSession]
    })

    expect(output).toMatchObject({ round: 1, developerSessionCount: 2 })
    expect(reviewerPromptsBySpecialty.logic[0]).toContain('/report/report.md')
  })

  it('gives the path of the handover only to the session that continues the task', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...handoverSession, ...developerSession]
    })

    const [firstSession, secondSession] = selectFirstPromptsOfSessions(
      developerPromptsBySpecialty.logic
    )
    const handoverPath = '/sessions/001-logic-developer-agent/handover.md'
    expect(firstSession).not.toContain(handoverPath)
    expect(secondSession).toContain(handoverPath)
    expect(secondSession).toContain('/task/task.md')
  })

  it('gives the paths of the review and of the handover to a session that continues the next round', async () => {
    const { developerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...developerSession, ...handoverSession, ...developerSession],
      reviewerReplies: [...changeRequest, ...approval]
    })

    const sessions = selectFirstPromptsOfSessions(developerPromptsBySpecialty.logic)
    expect(sessions).toHaveLength(3)
    expect(sessions[2]).toContain('/sessions/002-logic-reviewer-agent/review.md')
    expect(sessions[2]).toContain('/sessions/003-logic-developer-agent/handover.md')
  })

  it('records every session in the journal of the task', async () => {
    await runWorkflow({ developerReplies: [...handoverSession, ...developerSession] })

    const journal = await readJournal()
    expect(journal).toMatchObject([
      {
        type: 'session-started',
        number: 1,
        agentId: 'logic-developer-agent',
        role: 'developer',
        workflowId: 'develop-and-review',
        labels: { round: 1 }
      },
      {
        type: 'session-finished',
        number: 1,
        status: 'handover',
        contractFiles: [
          { kind: 'handover', path: 'sessions/001-logic-developer-agent/handover.md' }
        ]
      },
      { type: 'session-started', number: 2, role: 'developer' },
      {
        type: 'session-finished',
        number: 2,
        status: 'done',
        contractFiles: [{ kind: 'report', path: 'sessions/002-logic-developer-agent/report.md' }]
      },
      { type: 'session-started', number: 3, agentId: 'logic-reviewer-agent', role: 'reviewer' },
      {
        type: 'session-finished',
        number: 3,
        status: 'approve',
        contractFiles: [{ kind: 'review', path: 'sessions/003-logic-reviewer-agent/review.md' }]
      }
    ])
  })

  it('records the token usage of every session in the journal', async () => {
    await runWorkflow()

    const journal = await readJournal()
    const sessionUsage = {
      inputTokens: 20,
      outputTokens: 40,
      cachedInputTokens: 0,
      totalTokens: 60
    }
    expect(journal).toMatchObject([
      { type: 'session-started', number: 1 },
      { type: 'session-finished', number: 1, usage: sessionUsage },
      { type: 'session-started', number: 2 },
      { type: 'session-finished', number: 2, usage: sessionUsage }
    ])
  })

  it('keeps the files of the sessions after the run', async () => {
    await runWorkflow({ developerReplies: [...handoverSession, ...developerSession] })

    const handover = await readFile(
      join(tasksDirectory, TASK_ID, 'sessions', '001-logic-developer-agent', 'handover.md'),
      'utf8'
    )
    expect(handover).toBe(HANDOVER_TEXT)
  })

  it('continues the numbering of the sessions in a later run of the same task', async () => {
    await runWorkflow()

    const { output } = await runWorkflow()

    expect(output).toMatchObject({ reviewPath: 'sessions/004-logic-reviewer-agent/review.md' })
  })

  it('fails with CONTRACT_FILE_MISSING when the developer ends as done without a report', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [writeHandover, doneReply]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'CONTRACT_FILE_MISSING',
      details: { agentId: 'logic-developer-agent', sessionNumber: 1, kind: 'report' }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with CONTRACT_FILE_MISSING when the developer hands over without a handover', async () => {
    const { status, error } = await runWorkflow({
      developerReplies: [writeReport, handoverReply]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'CONTRACT_FILE_MISSING',
      details: { agentId: 'logic-developer-agent', sessionNumber: 1, kind: 'handover' }
    })
  })

  it('fails with CONTRACT_FILE_MISSING when the reviewer ends without a review', async () => {
    const { status, error } = await runWorkflow({
      reviewerReplies: [noteToolCall, approveReply]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'CONTRACT_FILE_MISSING',
      details: { agentId: 'logic-reviewer-agent', sessionNumber: 2, kind: 'review' }
    })
  })

  it('fails with CONTRACT_FILE_INVALID when the report lacks a section of its form', async () => {
    const reportWithoutDecisions = REPORT_TEXT.replace('## Decisions', 'Decisions:')
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [writeFileCall('/session/report.md', reportWithoutDecisions), doneReply]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'CONTRACT_FILE_INVALID',
      details: {
        agentId: 'logic-developer-agent',
        sessionNumber: 1,
        kind: 'report',
        missingSections: 'Decisions',
        emptySections: ''
      }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with CONTRACT_FILE_INVALID when the review is longer than its limit', async () => {
    const longReview = REVIEW_TEXT.padEnd(8_001, '.')
    const { status, error } = await runWorkflow({
      reviewerReplies: [writeFileCall('/session/review.md', longReview), approveReply]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'CONTRACT_FILE_INVALID',
      details: {
        agentId: 'logic-reviewer-agent',
        sessionNumber: 2,
        kind: 'review',
        characterCount: 8_001,
        maxCharacterCount: 8_000
      }
    })
  })

  it('records a session with an invalid contract file without the file in the journal', async () => {
    await runWorkflow({
      developerReplies: [writeFileCall('/session/report.md', 'Done.'), doneReply]
    })

    const journal = await readJournal()
    expect(journal).toMatchObject([
      { type: 'session-started', number: 1 },
      { type: 'session-finished', number: 1, status: 'done', contractFiles: [] }
    ])
  })

  it('records a session that failed its contract in the journal', async () => {
    await runWorkflow({ developerReplies: [writeHandover, doneReply] })

    const journal = await readJournal()
    expect(journal).toMatchObject([
      { type: 'session-started', number: 1 },
      { type: 'session-finished', number: 1, status: 'done', contractFiles: [] }
    ])
  })

  it('fails with DEVELOPER_SESSION_LIMIT_REACHED when the developer hands the task over in every session', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [...handoverSession, ...handoverSession],
      maxDeveloperSessions: 2
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_SESSION_LIMIT_REACHED',
      details: { specialty: 'logic', maxDeveloperSessions: 2 }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with DEVELOPER_RESULT_MISSING when a developer session ends without a result', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [noteToolCall]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_RESULT_MISSING',
      details: { specialty: 'logic', developerSessionCount: 1 }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with DEVELOPER_SESSION_STOPPED when a processor stops a developer session', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      developerReplies: [noteToolCall],
      maxTokenCount: 30
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_SESSION_STOPPED',
      details: { specialty: 'logic', developerSessionCount: 1, processorId: 'token-limit' }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with REVIEWER_SESSION_STOPPED when a processor stops a reviewer session', async () => {
    const { status, error } = await runWorkflow({
      reviewerReplies: [noteToolCall],
      reviewerMaxTokenCount: 30
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'REVIEWER_SESSION_STOPPED',
      details: { specialty: 'logic', round: 1, processorId: 'token-limit' }
    })
  })

  it('fails with REVIEWER_RESULT_MISSING when a reviewer session ends without a verdict', async () => {
    const { status, error } = await runWorkflow({ reviewerReplies: [noteToolCall] })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'REVIEWER_RESULT_MISSING',
      details: { specialty: 'logic', round: 1 }
    })
  })

  it('records a stopped reviewer session in the journal', async () => {
    await runWorkflow({ reviewerReplies: [noteToolCall], reviewerMaxTokenCount: 30 })

    const journal = await readJournal()
    expect(journal.at(-1)).toMatchObject({
      type: 'session-finished',
      number: 2,
      status: 'stopped',
      contractFiles: [],
      usage: { inputTokens: 10, outputTokens: 20, cachedInputTokens: 0, totalTokens: 30 }
    })
  })

  it('fails with DEVELOPER_SESSION_ABORTED when a developer session runs out of time', async () => {
    const { status, error, reviewerPromptsBySpecialty } = await runWorkflow({
      developerAbortSignal: createExpiredSignal()
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'DEVELOPER_SESSION_ABORTED',
      details: { specialty: 'logic', round: 1, developerSessionCount: 1 }
    })
    expect(reviewerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with REVIEWER_SESSION_ABORTED when a reviewer session runs out of time', async () => {
    const { status, error } = await runWorkflow({ reviewerAbortSignal: createExpiredSignal() })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'REVIEWER_SESSION_ABORTED',
      details: { specialty: 'logic', round: 1 }
    })
  })

  it('records an aborted session in the journal', async () => {
    await runWorkflow({ developerAbortSignal: createExpiredSignal() })

    const journal = await readJournal()
    expect(journal).toMatchObject([
      { type: 'session-started', number: 1 },
      { type: 'session-finished', number: 1, status: 'aborted', contractFiles: [] }
    ])
  })

  it('fails with TASK_SESSION_LIMIT_REACHED when a later run finds the sessions of the task spent', async () => {
    await runWorkflow({ maxTaskSessions: 2 })

    const { status, error, developerPromptsBySpecialty } = await runWorkflow({
      maxTaskSessions: 2
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'TASK_SESSION_LIMIT_REACHED',
      details: { taskId: TASK_ID, maxTaskSessions: 2 }
    })
    expect(developerPromptsBySpecialty.logic).toHaveLength(0)
  })

  it('fails with TASK_SESSION_LIMIT_REACHED when one run spends the sessions of the task', async () => {
    const { status, error } = await runWorkflow({
      developerReplies: [...handoverSession, ...handoverSession, ...handoverSession],
      maxDeveloperSessions: 3,
      maxTaskSessions: 2
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'TASK_SESSION_LIMIT_REACHED',
      details: { taskId: TASK_ID, maxTaskSessions: 2 }
    })
  })

  it('starts no session past the session limit of the task', async () => {
    await runWorkflow({
      developerReplies: [...handoverSession, ...handoverSession, ...handoverSession],
      maxDeveloperSessions: 3,
      maxTaskSessions: 2
    })

    const journal = await readJournal()
    expect(journal.filter((record) => record.type === 'session-started')).toHaveLength(2)
  })

  it('fails with INVALID_TASK_ID when the task id is not a kebab-case slug', async () => {
    const { status, error } = await runWorkflow({ taskId: '../outside' })

    expect(status).toBe('failed')
    expect(error).toMatchObject({ code: 'INVALID_TASK_ID' })
  })
})

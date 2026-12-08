import { mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { openTaskFolder } from './task-folder.js'
import type { TTaskFolder } from './task-folder.types.js'
import { readTaskJournal } from './task-journal.js'
import { finishTaskSession, startTaskSession } from './task-session.js'

const TASK_ID = 'add-sum-function'
const TASK_TEXT = 'Write a sum function.'
const STARTED_AT = new Date('2026-12-07T10:00:00.000Z')
const FINISHED_AT = new Date('2026-12-07T10:05:00.000Z')

const unlabeledDeveloperSession = {
  runId: 'run-1',
  workflowId: 'develop-and-review',
  agentId: 'logic-developer-agent',
  role: 'developer'
}

const developerSession = { ...unlabeledDeveloperSession, labels: { round: 1 } }

const SESSION_USAGE = {
  inputTokens: 1_200,
  outputTokens: 300,
  cachedInputTokens: 800,
  totalTokens: 1_500
}

let tasksDirectory = ''

async function openTask(): Promise<TTaskFolder> {
  return openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
}

beforeEach(async () => {
  tasksDirectory = await mkdtemp(join(tmpdir(), 'ork-tasks-'))
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(STARTED_AT)
})

afterEach(async () => {
  vi.useRealTimers()
  await rm(tasksDirectory, { recursive: true, force: true })
})

describe('startTaskSession', () => {
  it('creates the folder of the first session named by its number and the agent id', async () => {
    const taskFolder = await openTask()

    const session = await startTaskSession(taskFolder, developerSession)

    const sessionDirectory = join(taskFolder.sessionsDirectory, '001-logic-developer-agent')
    expect(session).toEqual({
      number: 1,
      sessionDirectory,
      sessionPath: 'sessions/001-logic-developer-agent'
    })
    expect((await stat(sessionDirectory)).isDirectory()).toBe(true)
  })

  it('appends a session-started record to the journal', async () => {
    const taskFolder = await openTask()

    await startTaskSession(taskFolder, developerSession)

    await expect(readTaskJournal(taskFolder)).resolves.toEqual([
      {
        type: 'session-started',
        number: 1,
        startedAt: STARTED_AT.toISOString(),
        runId: 'run-1',
        workflowId: 'develop-and-review',
        agentId: 'logic-developer-agent',
        role: 'developer',
        sessionPath: 'sessions/001-logic-developer-agent',
        labels: { round: 1 }
      }
    ])
  })

  it('records no labels when the workflow gives none', async () => {
    const taskFolder = await openTask()

    await startTaskSession(taskFolder, unlabeledDeveloperSession)

    await expect(readTaskJournal(taskFolder)).resolves.toMatchObject([{ labels: {} }])
  })

  it('continues the numbering of the journal when the task folder is opened again', async () => {
    await startTaskSession(await openTask(), developerSession)

    const session = await startTaskSession(await openTask(), {
      ...developerSession,
      runId: 'run-2',
      agentId: 'logic-reviewer-agent',
      role: 'reviewer'
    })

    expect(session).toMatchObject({ number: 2, sessionPath: 'sessions/002-logic-reviewer-agent' })
    await expect(readdir(join(tasksDirectory, TASK_ID, 'sessions'))).resolves.toEqual([
      '001-logic-developer-agent',
      '002-logic-reviewer-agent'
    ])
  })

  it.each(['Logic-Developer', 'logic_developer', '../logic-developer', 'logic/developer', ''])(
    'fails with INVALID_AGENT_ID and starts nothing when the agent id is "%s"',
    async (agentId) => {
      const taskFolder = await openTask()

      await expect(
        startTaskSession(taskFolder, { ...developerSession, agentId })
      ).rejects.toMatchObject({ code: 'INVALID_AGENT_ID', details: { agentId } })
      await expect(readTaskJournal(taskFolder)).resolves.toEqual([])
      await expect(readdir(taskFolder.sessionsDirectory)).resolves.toEqual([])
    }
  )
})

describe('finishTaskSession', () => {
  it('appends a session-finished record with the contract files and the token usage of the session', async () => {
    const taskFolder = await openTask()
    const { number } = await startTaskSession(taskFolder, developerSession)
    vi.setSystemTime(FINISHED_AT)

    await finishTaskSession(taskFolder, {
      number,
      status: 'handover',
      contractFiles: [{ kind: 'handover', fileName: 'handover.md' }],
      usage: SESSION_USAGE
    })

    const journal = await readTaskJournal(taskFolder)
    expect(journal[1]).toEqual({
      type: 'session-finished',
      number: 1,
      finishedAt: FINISHED_AT.toISOString(),
      status: 'handover',
      contractFiles: [{ kind: 'handover', path: 'sessions/001-logic-developer-agent/handover.md' }],
      usage: SESSION_USAGE
    })
  })

  it('fails with SESSION_NOT_STARTED and records nothing when no session has the number', async () => {
    const taskFolder = await openTask()
    await startTaskSession(taskFolder, developerSession)

    await expect(
      finishTaskSession(taskFolder, {
        number: 2,
        status: 'done',
        contractFiles: [],
        usage: SESSION_USAGE
      })
    ).rejects.toMatchObject({ code: 'SESSION_NOT_STARTED', details: { number: 2 } })
    await expect(readTaskJournal(taskFolder)).resolves.toHaveLength(1)
  })
})

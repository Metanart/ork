import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { openTaskFolder } from './task-folder.js'
import type { TRecordTaskWorktreeOptions, TTaskFolder } from './task-folder.types.js'
import { readTaskJournal } from './task-journal.js'
import { startTaskSession } from './task-session.js'
import { recordTaskWorktree } from './task-worktree.js'

const OPENED_AT = new Date('2026-12-11T09:00:00.000Z')
const OPENED_AGAIN_AT = new Date('2026-12-11T10:30:00.000Z')
const CREATED_WORKTREE: TRecordTaskWorktreeOptions = {
  worktreeDirectory: join(tmpdir(), 'worktrees', 'add-sum-function'),
  branch: 'pipeline/add-sum-function',
  baseRef: 'main',
  baseCommit: '0123456789abcdef0123456789abcdef01234567',
  isCreated: true
}
const OPENED_WORKTREE: TRecordTaskWorktreeOptions = {
  worktreeDirectory: CREATED_WORKTREE.worktreeDirectory,
  branch: CREATED_WORKTREE.branch,
  isCreated: false
}

let tasksDirectory = ''

function openTask(): Promise<TTaskFolder> {
  return openTaskFolder({
    tasksDirectory,
    taskId: 'add-sum-function',
    task: 'Write a sum function.'
  })
}

beforeEach(async () => {
  tasksDirectory = await mkdtemp(join(tmpdir(), 'ork-tasks-'))
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(OPENED_AT)
})

afterEach(async () => {
  vi.useRealTimers()
  await rm(tasksDirectory, { recursive: true, force: true })
})

describe('recordTaskWorktree', () => {
  it('adds a worktree-opened record with the time of the call to the journal of the task', async () => {
    const taskFolder = await openTask()

    await recordTaskWorktree(taskFolder, CREATED_WORKTREE)

    expect(await readTaskJournal(taskFolder)).toEqual([
      { type: 'worktree-opened', openedAt: OPENED_AT.toISOString(), ...CREATED_WORKTREE }
    ])
  })

  it('adds a record of a worktree that was opened again without a base', async () => {
    const taskFolder = await openTask()

    await recordTaskWorktree(taskFolder, OPENED_WORKTREE)

    expect(await readTaskJournal(taskFolder)).toEqual([
      {
        type: 'worktree-opened',
        openedAt: OPENED_AT.toISOString(),
        worktreeDirectory: CREATED_WORKTREE.worktreeDirectory,
        branch: CREATED_WORKTREE.branch,
        isCreated: false
      }
    ])
  })

  it('keeps the earlier records of the journal', async () => {
    const taskFolder = await openTask()
    await recordTaskWorktree(taskFolder, CREATED_WORKTREE)
    vi.setSystemTime(OPENED_AGAIN_AT)

    await recordTaskWorktree(taskFolder, OPENED_WORKTREE)

    expect(await readTaskJournal(taskFolder)).toEqual([
      { type: 'worktree-opened', openedAt: OPENED_AT.toISOString(), ...CREATED_WORKTREE },
      { type: 'worktree-opened', openedAt: OPENED_AGAIN_AT.toISOString(), ...OPENED_WORKTREE }
    ])
  })

  it('does not take the number of a session', async () => {
    const taskFolder = await openTask()
    await recordTaskWorktree(taskFolder, CREATED_WORKTREE)

    const session = await startTaskSession(taskFolder, {
      runId: 'run-1',
      workflowId: 'develop-and-review',
      agentId: 'developer',
      role: 'developer'
    })

    expect(session).toMatchObject({ number: 1, sessionPath: 'sessions/001-developer' })
  })
})

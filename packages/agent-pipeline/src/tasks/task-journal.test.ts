import { appendFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { openTaskFolder } from './task-folder.js'
import { readTaskJournal } from './task-journal.js'

let tasksDirectory = ''

beforeEach(async () => {
  tasksDirectory = await mkdtemp(join(tmpdir(), 'ork-tasks-'))
})

afterEach(async () => {
  await rm(tasksDirectory, { recursive: true, force: true })
})

describe('readTaskJournal', () => {
  it('returns no records for a new task', async () => {
    const taskFolder = await openTaskFolder({
      tasksDirectory,
      taskId: 'add-sum-function',
      task: 'Write a sum function.'
    })

    await expect(readTaskJournal(taskFolder)).resolves.toEqual([])
  })

  it('reads a session-finished record written without the token usage', async () => {
    const taskFolder = await openTaskFolder({
      tasksDirectory,
      taskId: 'add-sum-function',
      task: 'Write a sum function.'
    })
    const record = {
      type: 'session-finished',
      number: 1,
      finishedAt: '2026-12-07T10:05:00.000Z',
      status: 'done',
      contractFiles: []
    }
    await appendFile(
      taskFolder.journalFile,
      `${JSON.stringify(record)}
`
    )

    await expect(readTaskJournal(taskFolder)).resolves.toEqual([record])
  })

  it.each([
    { case: 'is not JSON', line: 'not a record' },
    { case: 'has an unknown type', line: JSON.stringify({ type: 'session-paused', number: 1 }) },
    {
      case: 'is a worktree-opened record without its branch',
      line: JSON.stringify({
        type: 'worktree-opened',
        openedAt: '2026-12-11T09:00:00.000Z',
        worktreeDirectory: 'the-worktree-of-the-task',
        baseRef: 'main',
        baseCommit: '0123456789abcdef0123456789abcdef01234567',
        isCreated: true
      })
    },
    {
      case: 'lacks the base commit of a created worktree',
      line: JSON.stringify({
        type: 'worktree-opened',
        openedAt: '2026-12-11T09:00:00.000Z',
        worktreeDirectory: 'the-worktree-of-the-task',
        branch: 'pipeline/add-sum-function',
        baseRef: 'main',
        isCreated: true
      })
    },
    {
      case: 'lacks the base ref of a created worktree',
      line: JSON.stringify({
        type: 'worktree-opened',
        openedAt: '2026-12-11T09:00:00.000Z',
        worktreeDirectory: 'the-worktree-of-the-task',
        branch: 'pipeline/add-sum-function',
        baseCommit: '0123456789abcdef0123456789abcdef01234567',
        isCreated: true
      })
    }
  ])('fails with JOURNAL_INVALID and the line number when a line $case', async ({ line }) => {
    const taskFolder = await openTaskFolder({
      tasksDirectory,
      taskId: 'add-sum-function',
      task: 'Write a sum function.'
    })
    await appendFile(taskFolder.journalFile, `${line}\n`)

    await expect(readTaskJournal(taskFolder)).rejects.toMatchObject({
      code: 'JOURNAL_INVALID',
      details: { journalFile: taskFolder.journalFile, lineNumber: 1 }
    })
  })
})

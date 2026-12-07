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

  it.each([
    { case: 'is not JSON', line: 'not a record' },
    { case: 'has an unknown type', line: JSON.stringify({ type: 'session-paused', number: 1 }) }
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

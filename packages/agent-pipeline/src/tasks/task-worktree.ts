import type {
  TRecordTaskWorktreeOptions,
  TTaskFolder,
  TWorktreeOpenedRecord
} from './task-folder.types.js'
import { appendTaskJournalRecord } from './task-journal.js'

function createWorktreeOpenedRecord(
  worktree: TRecordTaskWorktreeOptions,
  openedAt: string
): TWorktreeOpenedRecord {
  const { worktreeDirectory, branch } = worktree
  if (!worktree.isCreated) {
    return { type: 'worktree-opened', openedAt, worktreeDirectory, branch, isCreated: false }
  }
  const { baseRef, baseCommit } = worktree
  return {
    type: 'worktree-opened',
    openedAt,
    worktreeDirectory,
    branch,
    baseRef,
    baseCommit,
    isCreated: true
  }
}

export async function recordTaskWorktree(
  taskFolder: TTaskFolder,
  worktree: TRecordTaskWorktreeOptions
): Promise<void> {
  await appendTaskJournalRecord(
    taskFolder,
    createWorktreeOpenedRecord(worktree, new Date().toISOString())
  )
}

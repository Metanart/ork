import { appendFile, readFile } from 'node:fs/promises'
import { z } from 'zod'

import { taskJournalRecordSchema } from './task-folder.schemas.js'
import type { TTaskFolder, TTaskJournalRecord } from './task-folder.types.js'
import { TaskFolderError } from './task-folder-error.js'

function parseJournalLine(
  line: string,
  lineNumber: number,
  journalFile: string
): TTaskJournalRecord {
  try {
    return taskJournalRecordSchema.parse(JSON.parse(line))
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      throw new TaskFolderError(
        'JOURNAL_INVALID',
        `Line ${String(lineNumber)} of ${journalFile} is not a journal record`,
        { journalFile, lineNumber }
      )
    }
    throw error
  }
}

export async function readTaskJournal(taskFolder: TTaskFolder): Promise<TTaskJournalRecord[]> {
  const content = await readFile(taskFolder.journalFile, 'utf8')
  return content
    .split('\n')
    .map((line, index) => ({ line, lineNumber: index + 1 }))
    .filter(({ line }) => line.trim() !== '')
    .map(({ line, lineNumber }) => parseJournalLine(line, lineNumber, taskFolder.journalFile))
}

export async function appendTaskJournalRecord(
  taskFolder: TTaskFolder,
  record: TTaskJournalRecord
): Promise<void> {
  await appendFile(taskFolder.journalFile, `${JSON.stringify(record)}\n`)
}

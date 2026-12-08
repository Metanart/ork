import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import { SESSIONS_FOLDER_NAME } from './task-folder.js'
import { agentIdSchema } from './task-folder.schemas.js'
import type {
  TFinishTaskSessionOptions,
  TSessionStartedRecord,
  TStartTaskSessionOptions,
  TTaskFolder,
  TTaskJournalRecord,
  TTaskSession
} from './task-folder.types.js'
import { TaskFolderError } from './task-folder-error.js'
import { appendTaskJournalRecord, readTaskJournal } from './task-journal.js'

function isSessionStartedRecord(record: TTaskJournalRecord): record is TSessionStartedRecord {
  return record.type === 'session-started'
}

function formatSessionName(number: number, agentId: string): string {
  return `${String(number).padStart(3, '0')}-${agentId}`
}

export async function startTaskSession(
  taskFolder: TTaskFolder,
  { runId, workflowId, agentId, role, labels = {} }: TStartTaskSessionOptions
): Promise<TTaskSession> {
  if (!agentIdSchema.safeParse(agentId).success) {
    throw new TaskFolderError(
      'INVALID_AGENT_ID',
      `The agent id "${agentId}" is not a kebab-case slug`,
      { agentId }
    )
  }
  const startedNumbers = (await readTaskJournal(taskFolder))
    .filter(isSessionStartedRecord)
    .map((record) => record.number)
  const number = Math.max(0, ...startedNumbers) + 1
  const sessionName = formatSessionName(number, agentId)
  const sessionDirectory = join(taskFolder.sessionsDirectory, sessionName)
  const sessionPath = `${SESSIONS_FOLDER_NAME}/${sessionName}`
  await mkdir(sessionDirectory)
  await appendTaskJournalRecord(taskFolder, {
    type: 'session-started',
    number,
    startedAt: new Date().toISOString(),
    runId,
    workflowId,
    agentId,
    role,
    sessionPath,
    labels: { ...labels }
  })
  return { number, sessionDirectory, sessionPath }
}

export async function finishTaskSession(
  taskFolder: TTaskFolder,
  { number, status, contractFiles, usage }: TFinishTaskSessionOptions
): Promise<void> {
  const startedRecord = (await readTaskJournal(taskFolder))
    .filter(isSessionStartedRecord)
    .find((record) => record.number === number)
  if (!startedRecord) {
    throw new TaskFolderError(
      'SESSION_NOT_STARTED',
      `The task ${taskFolder.taskId} has no started session ${String(number)}`,
      { taskId: taskFolder.taskId, number }
    )
  }
  await appendTaskJournalRecord(taskFolder, {
    type: 'session-finished',
    number,
    finishedAt: new Date().toISOString(),
    status,
    contractFiles: contractFiles.map(({ kind, fileName }) => ({
      kind,
      path: `${startedRecord.sessionPath}/${fileName}`
    })),
    usage: { ...usage }
  })
}

import type { z } from 'zod'

import type {
  sessionFinishedRecordSchema,
  sessionStartedRecordSchema,
  sessionUsageSchema,
  taskJournalRecordSchema
} from './task-folder.schemas.js'

export type TTaskFolder = {
  readonly taskId: string
  readonly taskDirectory: string
  readonly taskFileDirectory: string
  readonly taskFile: string
  readonly journalFile: string
  readonly sessionsDirectory: string
  readonly workDirectory: string
}

export type TOpenTaskFolderOptions = {
  readonly tasksDirectory: string
  readonly taskId: string
  readonly task: string
}

export type TSessionLabels = Readonly<Record<string, string | number>>

export type TStartTaskSessionOptions = {
  readonly runId: string
  readonly workflowId: string
  readonly agentId: string
  readonly role: string
  readonly labels?: TSessionLabels
}

export type TTaskSession = {
  readonly number: number
  readonly sessionDirectory: string
  readonly sessionPath: string
}

export type TSessionContractFile = {
  readonly kind: string
  readonly fileName: string
}

export type TFinishTaskSessionOptions = {
  readonly number: number
  readonly status: string
  readonly contractFiles: readonly TSessionContractFile[]
  readonly usage: TSessionUsage
}

export type TSessionUsage = z.infer<typeof sessionUsageSchema>

export type TSessionStartedRecord = z.infer<typeof sessionStartedRecordSchema>

export type TSessionFinishedRecord = z.infer<typeof sessionFinishedRecordSchema>

export type TTaskJournalRecord = z.infer<typeof taskJournalRecordSchema>

export type TTaskFolderErrorCode =
  | 'INVALID_TASK_ID'
  | 'INVALID_AGENT_ID'
  | 'TASK_TEXT_CONFLICT'
  | 'SESSION_NOT_STARTED'
  | 'JOURNAL_INVALID'

export type TTaskFolderErrorDetails = Readonly<Record<string, string | number>>

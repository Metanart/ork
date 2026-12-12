import { describe, expect, it } from 'vitest'
import type { PruneResult } from '@mastra/core/storage'

import { pruneStorageAtStart } from './prune-storage-at-start.js'
import type { TPruneLogger } from './prune-storage-at-start.types.js'

type TLoggedEntry = {
  readonly level: 'info' | 'error'
  readonly message: string
  readonly details: unknown
}

function createRecordingLogger(): { logger: TPruneLogger; entries: TLoggedEntry[] } {
  const entries: TLoggedEntry[] = []
  return {
    entries,
    logger: {
      info: (message, details) => entries.push({ level: 'info', message, details }),
      error: (message, details) => entries.push({ level: 'error', message, details })
    }
  }
}

const PRUNE_RESULTS: PruneResult[] = [
  { domain: 'observability', table: 'span_events', deleted: 12, done: true },
  { domain: 'workflows', table: 'mastra_workflow_snapshot', deleted: 0, done: true }
]

describe('pruneStorageAtStart', () => {
  it('logs the rows each table lost', async () => {
    const { logger, entries } = createRecordingLogger()

    await pruneStorageAtStart({ storage: { prune: async () => PRUNE_RESULTS }, logger })

    expect(entries).toEqual([
      { level: 'info', message: expect.any(String), details: { results: PRUNE_RESULTS } }
    ])
  })

  it('logs the error of a failed prune and resolves', async () => {
    const { logger, entries } = createRecordingLogger()
    const pruneError = new Error('locked')

    await pruneStorageAtStart({
      storage: { prune: async () => Promise.reject(pruneError) },
      logger
    })

    expect(entries).toEqual([
      { level: 'error', message: expect.any(String), details: { error: pruneError } }
    ])
  })
})

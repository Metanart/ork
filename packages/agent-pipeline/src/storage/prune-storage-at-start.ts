import type { TPruneStorageAtStartOptions } from './prune-storage-at-start.types.js'

export async function pruneStorageAtStart({
  storage,
  logger
}: TPruneStorageAtStartOptions): Promise<void> {
  try {
    const results = await storage.prune()
    logger.info('Pruned the rows of the storage older than its retention', { results })
  } catch (error) {
    logger.error('Could not prune the storage at start', { error })
  }
}

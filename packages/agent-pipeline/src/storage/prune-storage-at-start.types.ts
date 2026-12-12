import type { IMastraLogger } from '@mastra/core/logger'
import type { MastraCompositeStore } from '@mastra/core/storage'

export type TPruneLogger = Pick<IMastraLogger, 'info' | 'error'>

export type TPruneStorageAtStartOptions = {
  readonly storage: Pick<MastraCompositeStore, 'prune'>
  readonly logger: TPruneLogger
}

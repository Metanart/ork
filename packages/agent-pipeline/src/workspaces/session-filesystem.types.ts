import type { LocalFilesystemOptions } from '@mastra/core/workspace'

export type TSessionFilesystemOptions = LocalFilesystemOptions & {
  readonly mountPath: string
  readonly listFinishedDocumentPaths: () => readonly string[]
}

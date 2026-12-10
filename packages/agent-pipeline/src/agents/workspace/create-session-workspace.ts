import { type AnyWorkspace, Workspace } from '@mastra/core/workspace'

import { DOCUMENTS_MOUNT_PATH } from '../documents/session-document-paths.js'
import type { TSessionDocumentsFilesystemOptions } from '../documents/session-documents.types.js'
import { SessionDocumentsFilesystem } from '../documents/session-documents-filesystem.js'

export function createSessionWorkspace(options: TSessionDocumentsFilesystemOptions): AnyWorkspace {
  return new Workspace({
    mounts: {
      [DOCUMENTS_MOUNT_PATH]: new SessionDocumentsFilesystem(options)
    }
  })
}

import {
  type AnyWorkspace,
  CompositeFilesystem,
  LocalFilesystem,
  LocalSandbox,
  Workspace
} from '@mastra/core/workspace'

import { DOCUMENTS_MOUNT_PATH } from '../documents/session-document-paths.js'
import { SessionDocumentsFilesystem } from '../documents/session-documents-filesystem.js'
import {
  GIVEN_DOCUMENTS_MOUNT_PATH,
  resolveGivenDocumentsDirectory
} from '../given-documents/given-document-paths.js'

import { resolveCommandTimeout } from './resolve-command-timeout.js'
import type { TCreateSessionWorkspaceOptions } from './session-workspace.types.js'
import { WORK_MOUNT_PATH } from './work-mount-path.js'

export function createSessionWorkspace({
  sessionDirectory,
  workDirectory,
  agentPreset,
  hasGivenDocuments
}: TCreateSessionWorkspaceOptions): AnyWorkspace {
  const { capabilities, writtenDocumentKinds } = agentPreset
  const canWriteFiles = capabilities.includes('write-files')
  const hasWorkFiles =
    workDirectory !== undefined && (canWriteFiles || capabilities.includes('read-files'))
  return new Workspace({
    filesystem: new CompositeFilesystem({
      mounts: {
        [DOCUMENTS_MOUNT_PATH]: new SessionDocumentsFilesystem({
          sessionDirectory,
          writtenDocumentKinds
        }),
        ...(hasGivenDocuments
          ? {
              [GIVEN_DOCUMENTS_MOUNT_PATH]: new LocalFilesystem({
                basePath: resolveGivenDocumentsDirectory(sessionDirectory),
                readOnly: true
              })
            }
          : {}),
        ...(hasWorkFiles
          ? {
              [WORK_MOUNT_PATH]: new LocalFilesystem({
                basePath: workDirectory,
                readOnly: !canWriteFiles
              })
            }
          : {})
      }
    }),
    ...(workDirectory !== undefined && capabilities.includes('run-commands')
      ? {
          sandbox: new LocalSandbox({
            workingDirectory: workDirectory,
            timeout: resolveCommandTimeout(agentPreset)
          })
        }
      : {})
  })
}

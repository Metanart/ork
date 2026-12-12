import {
  type AnyWorkspace,
  CompositeFilesystem,
  LocalFilesystem,
  LocalSandbox,
  Workspace,
  WORKSPACE_TOOLS,
  type WorkspaceToolsConfig
} from '@mastra/core/workspace'

import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

import { DOCUMENTS_MOUNT_PATH } from '../documents/session-document-paths.js'
import { SessionDocumentsFilesystem } from '../documents/session-documents-filesystem.js'
import {
  GIVEN_DOCUMENTS_MOUNT_PATH,
  resolveGivenDocumentsDirectory
} from '../given-documents/given-document-paths.js'

import { resolveCommandTimeout } from './resolve-command-timeout.js'
import type { TCreateSessionWorkspaceOptions } from './session-workspace.types.js'
import { WORK_MOUNT_PATH } from './work-mount-path.js'

const NO_TOOL_RESULT_TOKEN_LIMIT = Number.POSITIVE_INFINITY

function limitWorkspaceToolResults({ toolCall }: TAgentPreset): WorkspaceToolsConfig {
  const maxOutputTokens =
    toolCall.limits['tool-result-token-count']?.maximum ?? NO_TOOL_RESULT_TOKEN_LIMIT
  return Object.fromEntries(
    [...Object.values(WORKSPACE_TOOLS.FILESYSTEM), ...Object.values(WORKSPACE_TOOLS.SANDBOX)].map(
      (workspaceToolName) => [workspaceToolName, { maxOutputTokens }]
    )
  )
}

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
    tools: limitWorkspaceToolResults(agentPreset),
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

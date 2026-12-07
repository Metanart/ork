import { RequestContext } from '@mastra/core/request-context'
import {
  type AnyWorkspace,
  LocalFilesystem,
  Workspace,
  WORKSPACE_TOOLS
} from '@mastra/core/workspace'

import { sessionDirectoriesSchema } from './session-workspace.schemas.js'
import type { TSessionDirectories, TWorkAccess } from './session-workspace.types.js'
import { SessionWorkspaceError } from './session-workspace-error.js'

const SESSION_DIRECTORIES_KEY = 'sessionDirectories'

export function createSessionRequestContext(directories: TSessionDirectories): RequestContext {
  const requestContext = new RequestContext()
  requestContext.set(SESSION_DIRECTORIES_KEY, directories)
  return requestContext
}

function readSessionDirectories(requestContext: RequestContext): TSessionDirectories {
  const directories = sessionDirectoriesSchema.safeParse(
    requestContext.get(SESSION_DIRECTORIES_KEY)
  )
  if (!directories.success) {
    throw new SessionWorkspaceError(
      'SESSION_DIRECTORIES_MISSING',
      'The request names no session: run the agent through a workflow that opens a session'
    )
  }
  return directories.data
}

export function resolveSessionWorkspace(
  workAccess: TWorkAccess
): (context: { requestContext: RequestContext }) => Promise<AnyWorkspace> {
  return async ({ requestContext }) => {
    const {
      taskFileDirectory,
      sessionDirectory,
      workDirectory,
      sessionsDirectory,
      reportDirectory
    } = readSessionDirectories(requestContext)
    return new Workspace({
      id: 'session-workspace',
      name: 'Session workspace',
      mounts: {
        '/task': new LocalFilesystem({ basePath: taskFileDirectory, readOnly: true }),
        '/session': new LocalFilesystem({ basePath: sessionDirectory }),
        '/work': new LocalFilesystem({
          basePath: workDirectory,
          readOnly: workAccess === 'read-only'
        }),
        ...(sessionsDirectory
          ? { '/sessions': new LocalFilesystem({ basePath: sessionsDirectory, readOnly: true }) }
          : {}),
        ...(reportDirectory
          ? { '/report': new LocalFilesystem({ basePath: reportDirectory, readOnly: true }) }
          : {})
      },
      tools: {
        [WORKSPACE_TOOLS.FILESYSTEM.WRITE_FILE]: { requireReadBeforeWrite: true },
        [WORKSPACE_TOOLS.FILESYSTEM.EDIT_FILE]: { requireReadBeforeWrite: true }
      }
    })
  }
}

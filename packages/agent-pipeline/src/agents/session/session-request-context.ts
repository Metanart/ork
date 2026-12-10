import { RequestContext } from '@mastra/core/request-context'

import type { TSessionDirectories } from './session.types.js'

const SESSION_DIRECTORY_KEY = 'sessionDirectory'
const WORK_DIRECTORY_KEY = 'workDirectory'

function findDirectory(
  requestContext: RequestContext | undefined,
  key: string
): string | undefined {
  const directory: unknown = requestContext?.get(key)
  return typeof directory === 'string' && directory !== '' ? directory : undefined
}

export function createSessionRequestContext({
  sessionDirectory,
  workDirectory
}: TSessionDirectories): RequestContext {
  const requestContext = new RequestContext()
  requestContext.set(SESSION_DIRECTORY_KEY, sessionDirectory)
  if (workDirectory !== undefined) {
    requestContext.set(WORK_DIRECTORY_KEY, workDirectory)
  }
  return requestContext
}

export function findSessionDirectory(
  requestContext: RequestContext | undefined
): string | undefined {
  return findDirectory(requestContext, SESSION_DIRECTORY_KEY)
}

export function findWorkDirectory(requestContext: RequestContext | undefined): string | undefined {
  return findDirectory(requestContext, WORK_DIRECTORY_KEY)
}

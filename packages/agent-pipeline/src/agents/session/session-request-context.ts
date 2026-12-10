import { RequestContext } from '@mastra/core/request-context'

const SESSION_DIRECTORY_KEY = 'sessionDirectory'

export function createSessionRequestContext(sessionDirectory: string): RequestContext {
  const requestContext = new RequestContext()
  requestContext.set(SESSION_DIRECTORY_KEY, sessionDirectory)
  return requestContext
}

export function findSessionDirectory(
  requestContext: RequestContext | undefined
): string | undefined {
  const sessionDirectory: unknown = requestContext?.get(SESSION_DIRECTORY_KEY)
  return typeof sessionDirectory === 'string' && sessionDirectory !== ''
    ? sessionDirectory
    : undefined
}

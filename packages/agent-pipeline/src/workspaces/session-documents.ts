import type { RequestContext } from '@mastra/core/request-context'

const SESSION_DOCUMENTS_KEY = 'sessionDocuments'

class SessionDocuments {
  readonly #finishedPaths = new Set<string>()

  finish(path: string): void {
    this.#finishedPaths.add(path)
  }

  listFinishedPaths(): readonly string[] {
    return [...this.#finishedPaths]
  }
}

export function addSessionDocuments(requestContext: RequestContext): void {
  requestContext.set(SESSION_DOCUMENTS_KEY, new SessionDocuments())
}

function readSessionDocuments(requestContext: RequestContext): SessionDocuments {
  const sessionDocuments = requestContext.get(SESSION_DOCUMENTS_KEY)
  if (sessionDocuments instanceof SessionDocuments) {
    return sessionDocuments
  }
  const createdSessionDocuments = new SessionDocuments()
  requestContext.set(SESSION_DOCUMENTS_KEY, createdSessionDocuments)
  return createdSessionDocuments
}

export function finishSessionDocument(requestContext: RequestContext, path: string): void {
  readSessionDocuments(requestContext).finish(path)
}

export function readFinishedDocumentPaths(requestContext: RequestContext): readonly string[] {
  return readSessionDocuments(requestContext).listFinishedPaths()
}

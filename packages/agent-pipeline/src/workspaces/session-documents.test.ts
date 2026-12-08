import { describe, expect, it } from 'vitest'
import { RequestContext } from '@mastra/core/request-context'

import { finishSessionDocument, readFinishedDocumentPaths } from './session-documents.js'
import { createSessionRequestContext } from './session-workspace.js'

const DIRECTORIES = {
  taskFileDirectory: 'task',
  sessionDirectory: 'session',
  workDirectory: 'work'
}

describe('readFinishedDocumentPaths', () => {
  it('reads no finished documents in a new session', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)

    expect(readFinishedDocumentPaths(requestContext)).toEqual([])
  })

  it('reads the documents the session finished', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)

    finishSessionDocument(requestContext, '/session/report.md')
    finishSessionDocument(requestContext, '/session/handover.md')

    expect(readFinishedDocumentPaths(requestContext)).toEqual([
      '/session/report.md',
      '/session/handover.md'
    ])
  })

  it('keeps the finished documents of each session apart', () => {
    const firstRequestContext = createSessionRequestContext(DIRECTORIES)
    const secondRequestContext = createSessionRequestContext(DIRECTORIES)

    finishSessionDocument(firstRequestContext, '/session/report.md')

    expect(readFinishedDocumentPaths(secondRequestContext)).toEqual([])
  })

  it('shares the finished documents of a session with a copy of its request context', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)
    const copiedRequestContext = new RequestContext<unknown>([...requestContext.entries()])

    finishSessionDocument(copiedRequestContext, '/session/report.md')

    expect(readFinishedDocumentPaths(requestContext)).toEqual(['/session/report.md'])
  })

  it('keeps the finished documents of a request made without a session request context', () => {
    const requestContext = new RequestContext()

    finishSessionDocument(requestContext, '/session/findings.md')

    expect(readFinishedDocumentPaths(requestContext)).toEqual(['/session/findings.md'])
  })
})

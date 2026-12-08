import { describe, expect, it } from 'vitest'

import {
  createSessionRequestContext,
  finishSessionDocument,
  submitSessionVerdict
} from '@/workspaces'

import { readSessionOutcome } from './session-outcome.js'

const DIRECTORIES = {
  taskFileDirectory: 'task',
  sessionDirectory: 'session',
  workDirectory: 'work'
}

describe('readSessionOutcome', () => {
  it('reads a session without a finished document as unfinished', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)

    expect(readSessionOutcome(requestContext)).toEqual({
      status: 'unfinished',
      finishedDocumentPaths: []
    })
  })

  it('reads a session that finished only its handover as handed over', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)
    finishSessionDocument(requestContext, '/session/handover.md')

    expect(readSessionOutcome(requestContext)).toEqual({
      status: 'handover',
      finishedDocumentPaths: ['/session/handover.md']
    })
  })

  it('reads a session that finished a document other than the handover as done', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)
    finishSessionDocument(requestContext, '/session/report.md')

    expect(readSessionOutcome(requestContext)).toEqual({
      status: 'done',
      finishedDocumentPaths: ['/session/report.md']
    })
  })

  it('reads a session that finished its handover and its report as done', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)
    finishSessionDocument(requestContext, '/session/handover.md')
    finishSessionDocument(requestContext, '/session/report.md')

    expect(readSessionOutcome(requestContext)).toEqual({
      status: 'done',
      finishedDocumentPaths: ['/session/handover.md', '/session/report.md']
    })
  })

  it('reads the verdict the session submitted', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)
    finishSessionDocument(requestContext, '/session/findings.md')
    submitSessionVerdict(requestContext, 'request-changes')

    expect(readSessionOutcome(requestContext)).toEqual({
      status: 'done',
      verdict: 'request-changes',
      finishedDocumentPaths: ['/session/findings.md']
    })
  })
})

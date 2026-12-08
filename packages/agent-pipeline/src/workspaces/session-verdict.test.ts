import { describe, expect, it } from 'vitest'
import { RequestContext } from '@mastra/core/request-context'

import { readSessionVerdict, submitSessionVerdict } from './session-verdict.js'
import { createSessionRequestContext } from './session-workspace.js'

const DIRECTORIES = {
  taskFileDirectory: 'task',
  sessionDirectory: 'session',
  workDirectory: 'work'
}

describe('readSessionVerdict', () => {
  it('reads no verdict in a new session', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)

    expect(readSessionVerdict(requestContext)).toBeUndefined()
  })

  it('reads the verdict the session submitted', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)

    submitSessionVerdict(requestContext, 'request-changes')

    expect(readSessionVerdict(requestContext)).toBe('request-changes')
  })

  it('keeps the verdict of each session apart', () => {
    const firstRequestContext = createSessionRequestContext(DIRECTORIES)
    const secondRequestContext = createSessionRequestContext(DIRECTORIES)

    submitSessionVerdict(firstRequestContext, 'approve')

    expect(readSessionVerdict(secondRequestContext)).toBeUndefined()
  })

  it('shares the verdict of a session with a copy of its request context', () => {
    const requestContext = createSessionRequestContext(DIRECTORIES)
    const copiedRequestContext = new RequestContext<unknown>([...requestContext.entries()])

    submitSessionVerdict(copiedRequestContext, 'approve')

    expect(readSessionVerdict(requestContext)).toBe('approve')
  })

  it('keeps the verdict of a request made without a session request context', () => {
    const requestContext = new RequestContext()

    submitSessionVerdict(requestContext, 'approve')

    expect(readSessionVerdict(requestContext)).toBe('approve')
  })
})

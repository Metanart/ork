import { describe, expect, it } from 'vitest'

import { canAgentHandlerFollow } from './can-agent-handler-follow.js'

describe('canAgentHandlerFollow', () => {
  it('lets a retry follow handlers that are not a retry', () => {
    const canFollow = canAgentHandlerFollow('retry', ['check-consistency'])

    expect(canFollow).toBe(true)
  })

  it('lets another handler follow a retry', () => {
    const canFollow = canAgentHandlerFollow('escalate', ['retry'])

    expect(canFollow).toBe(true)
  })

  it('does not let a retry follow a retry', () => {
    const canFollow = canAgentHandlerFollow('retry', ['retry', 'escalate'])

    expect(canFollow).toBe(false)
  })

  it('does not let a handler without a run condition follow anything', () => {
    const canFollow = canAgentHandlerFollow('warn-before-stop', [])

    expect(canFollow).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'

import { findAgentHandlerRunCondition } from './find-agent-handler-run-condition.js'

describe('findAgentHandlerRunCondition', () => {
  it('runs a handler always when no retry comes before it', () => {
    const runCondition = findAgentHandlerRunCondition('escalate', ['check-consistency'])

    expect(runCondition).toBe('always')
  })

  it('runs the first retry while its retries remain', () => {
    const runCondition = findAgentHandlerRunCondition('retry', ['check-consistency'])

    expect(runCondition).toBe('retries-remain')
  })

  it('runs a handler after a retry once the retries are exhausted', () => {
    const runCondition = findAgentHandlerRunCondition('escalate', ['check-consistency', 'retry'])

    expect(runCondition).toBe('retries-exhausted')
  })
})

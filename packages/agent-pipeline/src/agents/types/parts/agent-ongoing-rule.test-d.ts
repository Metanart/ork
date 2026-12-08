import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentOngoingRule } from './agent-ongoing-rule.types.js'

describe('TAgentOngoingRule', () => {
  it('accepts a handler run every amount of a limit of the scope', () => {
    expectTypeOf({
      handler: 'update-checkpoint',
      every: { limit: 'nested-scope-count', amount: 8 }
    } as const).toExtend<TAgentOngoingRule<'session'>>()
  })

  it('rejects a limit that the scope does not allow', () => {
    expectTypeOf({
      handler: 'update-checkpoint',
      every: { limit: 'nested-scope-count', amount: 8 }
    } as const).not.toExtend<TAgentOngoingRule<'tool'>>()
  })

  it('rejects a handler that does not run by intervals', () => {
    expectTypeOf({
      handler: 'write-handover',
      every: { limit: 'nested-scope-count', amount: 8 }
    } as const).not.toExtend<TAgentOngoingRule<'session'>>()
  })
})

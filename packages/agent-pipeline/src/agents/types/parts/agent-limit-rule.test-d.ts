import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentLimitRule } from './agent-limit-rule.types.js'

describe('TAgentLimitRule', () => {
  it('accepts a limit of the scope with its stop rule', () => {
    expectTypeOf({
      limit: 'token-count',
      maximum: 600_000,
      warningThreshold: 450_000,
      mode: 'stop',
      effect: 'end-after-current',
      handlers: { execution: ['warn-before-stop'] }
    } as const).toExtend<TAgentLimitRule<'session'>>()
  })

  it('rejects a limit that the scope does not allow', () => {
    expectTypeOf({
      limit: 'cost',
      maximum: 1_000,
      mode: 'stop',
      effect: 'interrupt-current',
      handlers: {}
    } as const).not.toExtend<TAgentLimitRule<'tool'>>()
  })
})

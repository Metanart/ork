import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentStopEffectByScope } from './agent-stop-effect-by-scope.types.js'
import type { TAgentStopEffectByScopeAndLimit } from './agent-stop-effect-by-scope-and-limit.types.js'

describe('TAgentStopEffectByScopeAndLimit', () => {
  it('uses every effect of a scope at one of its limits', () => {
    expectTypeOf<
      TAgentStopEffectByScopeAndLimit['session'][keyof TAgentStopEffectByScopeAndLimit['session']]
    >().toEqualTypeOf<TAgentStopEffectByScope['session']>()
    expectTypeOf<
      TAgentStopEffectByScopeAndLimit['step'][keyof TAgentStopEffectByScopeAndLimit['step']]
    >().toEqualTypeOf<TAgentStopEffectByScope['step']>()
    expectTypeOf<
      TAgentStopEffectByScopeAndLimit['tool'][keyof TAgentStopEffectByScopeAndLimit['tool']]
    >().toEqualTypeOf<TAgentStopEffectByScope['tool']>()
  })

  it('acts on a count of nested scopes only between them', () => {
    expectTypeOf<
      TAgentStopEffectByScopeAndLimit['session']['nested-scope-count' | 'repeated-scope-count']
    >().toEqualTypeOf<'end-after-current'>()
    expectTypeOf<TAgentStopEffectByScopeAndLimit['step']['nested-scope-count']>().toEqualTypeOf<
      'end-after-current' | 'skip-next'
    >()
  })

  it('gives the retry count no effect', () => {
    expectTypeOf<TAgentStopEffectByScopeAndLimit['step']['retry-count']>().toEqualTypeOf<never>()
    expectTypeOf<TAgentStopEffectByScopeAndLimit['tool']['retry-count']>().toEqualTypeOf<never>()
  })
})

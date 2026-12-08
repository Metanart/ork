import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentLimit } from '../../agent-limit/types/agent-limit.types.js'
import type { TAgentStopEffect } from '../types/agent-stop-effect.types.js'

import type { TAgentStopEffectByLimit } from './agent-stop-effect-by-limit.types.js'

describe('TAgentStopEffectByLimit', () => {
  it('uses every effect at one of the limits', () => {
    expectTypeOf<TAgentStopEffectByLimit[TAgentLimit]>().toEqualTypeOf<TAgentStopEffect>()
  })

  it('acts on a count of nested scopes only between them', () => {
    expectTypeOf<
      TAgentStopEffectByLimit['nested-scope-count' | 'repeated-scope-count']
    >().toEqualTypeOf<'end-after-current' | 'skip-next'>()
  })

  it('gives the retry count no effect', () => {
    expectTypeOf<TAgentStopEffectByLimit['retry-count']>().toEqualTypeOf<never>()
  })
})

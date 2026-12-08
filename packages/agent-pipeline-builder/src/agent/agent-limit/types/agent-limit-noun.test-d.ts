import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentLimitNouns } from './agent-limit-noun.types.js'

describe('TAgentLimitNouns', () => {
  it('names only the limits of each scope', () => {
    expectTypeOf<keyof TAgentLimitNouns['tool']>().toEqualTypeOf<
      'duration' | 'output-token-count' | 'retry-count'
    >()
  })
})

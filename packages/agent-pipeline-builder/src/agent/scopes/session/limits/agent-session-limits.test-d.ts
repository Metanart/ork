import { describe, expectTypeOf, it } from 'vitest'

import type { AGENT_SESSION_LIMITS } from './agent-session-limits.js'
import type { TAgentSessionLimit } from './agent-session-limits.types.js'

describe('AGENT_SESSION_LIMITS', () => {
  it('holds every limit of the session', () => {
    expectTypeOf<(typeof AGENT_SESSION_LIMITS)[number]>().toEqualTypeOf<TAgentSessionLimit>()
  })
})

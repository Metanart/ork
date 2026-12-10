import { describe, expectTypeOf, it } from 'vitest'

import type { AGENT_SESSION_STEP_LIMITS } from './agent-step-limits.js'
import type { TAgentSessionStepLimit } from './agent-step-limits.types.js'

describe('AGENT_SESSION_STEP_LIMITS', () => {
  it('holds every limit of the agent step', () => {
    expectTypeOf<
      (typeof AGENT_SESSION_STEP_LIMITS)[number]
    >().toEqualTypeOf<TAgentSessionStepLimit>()
  })
})

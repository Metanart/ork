import { describe, expectTypeOf, it } from 'vitest'

import type { AGENT_SESSION_STEP_LIMITS } from './agent-step-limits.js'
import type {
  TAgentSessionStepLimit,
  TAgentSessionStepLimitWithWarning
} from './agent-step-limits.types.js'
import type { AGENT_SESSION_STEP_LIMITS_WITH_WARNING } from './agent-step-limits-with-warning.js'

describe('AGENT_SESSION_STEP_LIMITS', () => {
  it('holds every limit of the agent step', () => {
    expectTypeOf<
      (typeof AGENT_SESSION_STEP_LIMITS)[number]
    >().toEqualTypeOf<TAgentSessionStepLimit>()
  })
})

describe('AGENT_SESSION_STEP_LIMITS_WITH_WARNING', () => {
  it('holds every limit of the agent step that has a warning', () => {
    expectTypeOf<
      (typeof AGENT_SESSION_STEP_LIMITS_WITH_WARNING)[number]
    >().toEqualTypeOf<TAgentSessionStepLimitWithWarning>()
  })
})

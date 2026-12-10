import { describe, expectTypeOf, it } from 'vitest'

import type { AGENT_ROLES } from './agent-roles.js'
import type { TAgentRole } from './agent-roles.types.js'

describe('AGENT_ROLES', () => {
  it('holds every role of an agent', () => {
    expectTypeOf<(typeof AGENT_ROLES)[number]>().toEqualTypeOf<TAgentRole>()
  })
})

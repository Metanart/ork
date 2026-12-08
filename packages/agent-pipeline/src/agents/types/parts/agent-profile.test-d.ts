import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentProfile } from './agent-profile.types.js'

describe('TAgentProfile', () => {
  it('accepts a role with a specialization that the role allows', () => {
    expectTypeOf({
      role: 'developer',
      specialization: 'database'
    } as const).toExtend<TAgentProfile>()
  })

  it('accepts a role that allows specializations without a specialization', () => {
    expectTypeOf({ role: 'developer' } as const).toExtend<TAgentProfile>()
  })

  it('rejects a specialization that the role does not allow', () => {
    expectTypeOf({ role: 'architect', specialization: 'ui' } as const).not.toExtend<TAgentProfile>()
  })

  it('rejects a specialization for a role without specializations', () => {
    expectTypeOf({
      role: 'manager',
      specialization: 'backend'
    } as const).not.toExtend<TAgentProfile>()
  })

  it('accepts a role without specializations alone', () => {
    expectTypeOf({ role: 'manager' } as const).toExtend<TAgentProfile>()
  })
})

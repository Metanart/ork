import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentStopEffect } from '../types/agent-stop-effect.types.js'

import type { TAgentStopModeByEffect } from './agent-stop-mode-by-effect.types.js'

describe('TAgentStopModeByEffect', () => {
  it('lets a scope pause only where its running scope is left to finish', () => {
    expectTypeOf<TAgentStopModeByEffect['end-after-current']>().toEqualTypeOf<'pause' | 'stop'>()
    expectTypeOf<
      TAgentStopModeByEffect[Exclude<TAgentStopEffect, 'end-after-current'>]
    >().toEqualTypeOf<'stop'>()
  })
})

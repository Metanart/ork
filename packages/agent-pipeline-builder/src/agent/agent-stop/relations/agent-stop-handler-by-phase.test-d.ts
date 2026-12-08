import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopMode } from '../types/agent-stop.types.js'
import type { TAgentStopHandler } from '../types/agent-stop-handler.types.js'

import type { TAgentStopHandlerByMode } from './agent-stop-handler-by-mode.types.js'
import type { TAgentStopHandlerByPhase } from './agent-stop-handler-by-phase.types.js'

describe('TAgentStopHandlerByPhase', () => {
  it('places every stop handler in a phase or after a stop mode', () => {
    expectTypeOf<
      TAgentStopHandlerByPhase[TAgentScopePhase] | TAgentStopHandlerByMode[TAgentStopMode]
    >().toEqualTypeOf<TAgentStopHandler>()
  })
})

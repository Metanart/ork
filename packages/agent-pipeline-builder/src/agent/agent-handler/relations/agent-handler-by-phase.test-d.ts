import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentHandler } from '../types/agent-handler.types.js'

import type { TAgentHandlerByMode } from './agent-handler-by-mode.types.js'
import type { TAgentHandlerByPhase } from './agent-handler-by-phase.types.js'

describe('TAgentHandlerByPhase', () => {
  it('places every handler in a phase or after a stop mode', () => {
    expectTypeOf<
      TAgentHandlerByPhase[TAgentScopePhase] | TAgentHandlerByMode[TAgentStopMode]
    >().toEqualTypeOf<TAgentHandler>()
  })
})

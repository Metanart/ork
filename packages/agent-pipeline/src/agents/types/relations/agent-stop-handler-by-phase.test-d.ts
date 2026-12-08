import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentScopePhase } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentStopMode } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop.types.js'
import type { TAgentStopHandler } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'

import type { TAgentStopHandlerByMode } from './agent-stop-handler-by-mode.types.js'
import type { TAgentStopHandlerByPhase } from './agent-stop-handler-by-phase.types.js'

describe('TAgentStopHandlerByPhase', () => {
  it('places every stop handler in a phase or after a stop mode', () => {
    expectTypeOf<
      TAgentStopHandlerByPhase[TAgentScopePhase] | TAgentStopHandlerByMode[TAgentStopMode]
    >().toEqualTypeOf<TAgentStopHandler>()
  })
})

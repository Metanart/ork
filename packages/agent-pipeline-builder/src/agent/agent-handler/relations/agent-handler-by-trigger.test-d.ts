import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'
import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'
import type { TAgentHandler, TAgentHandlerTrigger } from '../types/agent-handler.types.js'

import type { TAgentHandlerByMode } from './agent-handler-by-mode.types.js'
import type { TAgentHandlerByPhase } from './agent-handler-by-phase.types.js'
import type { TAgentHandlerByTrigger } from './agent-handler-by-trigger.types.js'

describe('TAgentHandlerByTrigger', () => {
  it('warns before a stop when a limit reaches its threshold', () => {
    expectTypeOf<TAgentHandlerByTrigger['threshold']>().toEqualTypeOf<'warn-before-stop'>()
  })

  it('updates the checkpoint on an interval of a limit', () => {
    expectTypeOf<TAgentHandlerByTrigger['interval']>().toEqualTypeOf<'update-checkpoint'>()
  })

  it('runs at the stop the phase handlers that no threshold or interval runs', () => {
    expectTypeOf<TAgentHandlerByTrigger['stop']>().toEqualTypeOf<
      Exclude<
        TAgentHandlerByPhase[TAgentScopePhase],
        TAgentHandlerByTrigger['threshold'] | TAgentHandlerByTrigger['interval']
      >
    >()
  })

  it('runs after a stop the handlers of the stop modes', () => {
    expectTypeOf<TAgentHandlerByTrigger['after-stop']>().toEqualTypeOf<
      TAgentHandlerByMode[TAgentStopMode]
    >()
  })

  it('runs after a failure the handlers of the mode that ends the scope', () => {
    expectTypeOf<TAgentHandlerByTrigger['after-failure']>().toEqualTypeOf<
      TAgentHandlerByMode['stop']
    >()
  })

  it('gives every handler a trigger', () => {
    expectTypeOf<TAgentHandlerByTrigger[TAgentHandlerTrigger]>().toEqualTypeOf<TAgentHandler>()
  })
})

import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentHandlerRunCondition } from '../types/agent-handler.types.js'

import type { TAgentHandlerByRunCondition } from './agent-handler-by-run-condition.types.js'
import type { TAgentHandlerByTrigger } from './agent-handler-by-trigger.types.js'

describe('TAgentHandlerByRunCondition', () => {
  it('gives a run condition to every handler that runs after a stop or after a failure', () => {
    expectTypeOf<TAgentHandlerByRunCondition[TAgentHandlerRunCondition]>().toEqualTypeOf<
      TAgentHandlerByTrigger['after-stop' | 'after-failure']
    >()
  })
})

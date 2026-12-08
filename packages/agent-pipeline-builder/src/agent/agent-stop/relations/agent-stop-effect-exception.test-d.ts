import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentLimitByScope } from '../../agent-limit/relations/agent-limit-by-scope.types.js'
import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'

import type { TAgentStopEffectByLimit } from './agent-stop-effect-by-limit.types.js'
import type { TAgentStopEffectByScope } from './agent-stop-effect-by-scope.types.js'
import type { TAgentStopEffectException } from './agent-stop-effect-exception.types.js'

describe('TAgentStopEffectException', () => {
  it('names only combinations that the scope and the limit allow', () => {
    expectTypeOf<TAgentStopEffectException>().toExtend<
      {
        readonly [GScope in TAgentScope]: {
          readonly [GLimit in TAgentLimitByScope[GScope]]: {
            readonly scope: GScope
            readonly limit: GLimit
            readonly effect: TAgentStopEffectByScope[GScope] & TAgentStopEffectByLimit[GLimit]
          }
        }[TAgentLimitByScope[GScope]]
      }[TAgentScope]
    >()
  })
})

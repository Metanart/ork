import { describe, expectTypeOf, it } from 'vitest'

import type { AGENT_VERDICTS } from './agent-verdicts.js'
import type { TAgentVerdict } from './agent-verdicts.types.js'

describe('AGENT_VERDICTS', () => {
  it('holds every verdict of an agent', () => {
    expectTypeOf<(typeof AGENT_VERDICTS)[number]>().toEqualTypeOf<TAgentVerdict>()
  })
})

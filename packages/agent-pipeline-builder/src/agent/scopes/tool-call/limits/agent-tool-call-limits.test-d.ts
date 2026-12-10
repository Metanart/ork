import { describe, expectTypeOf, it } from 'vitest'

import type { AGENT_TOOL_CALL_LIMITS } from './agent-tool-call-limits.js'
import type { TAgentToolCallLimit } from './agent-tool-call-limits.types.js'

describe('AGENT_TOOL_CALL_LIMITS', () => {
  it('holds every limit of the tool call', () => {
    expectTypeOf<(typeof AGENT_TOOL_CALL_LIMITS)[number]>().toEqualTypeOf<TAgentToolCallLimit>()
  })
})

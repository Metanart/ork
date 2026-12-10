import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'

import type { TAgentToolSchema } from './agent-tools.types.js'

describe('the type of a tool contract', () => {
  it('is a JSON Schema that Zod reads', () => {
    expectTypeOf<TAgentToolSchema>().toExtend<z.core.JSONSchema.JSONSchema>()
  })
})

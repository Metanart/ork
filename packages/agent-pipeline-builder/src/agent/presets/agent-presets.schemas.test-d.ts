import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'

import type { agentPresetSchema } from './agent-presets.schemas.js'
import type { TAgentPreset } from './agent-presets.types.js'

describe('agentPresetSchema', () => {
  it('accepts every preset that the type of the built preset allows', () => {
    expectTypeOf<TAgentPreset>().toExtend<z.input<typeof agentPresetSchema>>()
  })

  it('accepts no preset that the type of the built preset rejects', () => {
    expectTypeOf<z.output<typeof agentPresetSchema>>().toExtend<TAgentPreset>()
  })
})

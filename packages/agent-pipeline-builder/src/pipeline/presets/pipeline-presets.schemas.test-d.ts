import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'

import type { pipelinePresetSchema } from './pipeline-presets.schemas.js'
import type { TPipelinePreset } from './pipeline-presets.types.js'

describe('pipelinePresetSchema', () => {
  it('accepts every preset that the type of the built preset allows', () => {
    expectTypeOf<TPipelinePreset>().toExtend<z.input<typeof pipelinePresetSchema>>()
  })

  it('accepts no preset that the type of the built preset rejects', () => {
    expectTypeOf<z.output<typeof pipelinePresetSchema>>().toExtend<TPipelinePreset>()
  })
})

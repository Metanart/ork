import { describe, expectTypeOf, it } from 'vitest'

import type { PIPELINE_ROUND_LIMITS } from './pipeline-round-limits.js'
import type { TPipelineRoundLimit } from './pipeline-round-limits.types.js'

describe('PIPELINE_ROUND_LIMITS', () => {
  it('holds every limit of the round', () => {
    expectTypeOf<(typeof PIPELINE_ROUND_LIMITS)[number]>().toEqualTypeOf<TPipelineRoundLimit>()
  })
})

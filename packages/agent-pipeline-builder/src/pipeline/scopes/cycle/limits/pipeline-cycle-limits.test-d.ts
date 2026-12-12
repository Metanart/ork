import { describe, expectTypeOf, it } from 'vitest'

import type { PIPELINE_CYCLE_LIMITS } from './pipeline-cycle-limits.js'
import type { TPipelineCycleLimit } from './pipeline-cycle-limits.types.js'

describe('PIPELINE_CYCLE_LIMITS', () => {
  it('holds every limit of the cycle', () => {
    expectTypeOf<(typeof PIPELINE_CYCLE_LIMITS)[number]>().toEqualTypeOf<TPipelineCycleLimit>()
  })
})

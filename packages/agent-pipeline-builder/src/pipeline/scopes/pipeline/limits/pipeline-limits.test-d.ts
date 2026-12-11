import { describe, expectTypeOf, it } from 'vitest'

import type { PIPELINE_LIMITS } from './pipeline-limits.js'
import type { TPipelineLimit } from './pipeline-limits.types.js'

describe('PIPELINE_LIMITS', () => {
  it('holds every limit of the pipeline', () => {
    expectTypeOf<(typeof PIPELINE_LIMITS)[number]>().toEqualTypeOf<TPipelineLimit>()
  })
})

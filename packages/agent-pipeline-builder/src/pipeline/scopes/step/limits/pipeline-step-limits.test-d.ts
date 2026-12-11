import { describe, expectTypeOf, it } from 'vitest'

import type { PIPELINE_STEP_LIMITS } from './pipeline-step-limits.js'
import type { TPipelineStepLimit } from './pipeline-step-limits.types.js'

describe('PIPELINE_STEP_LIMITS', () => {
  it('holds every limit of the step of the pipeline', () => {
    expectTypeOf<(typeof PIPELINE_STEP_LIMITS)[number]>().toEqualTypeOf<TPipelineStepLimit>()
  })
})

import { describe, expectTypeOf, it } from 'vitest'

import type { PIPELINE_STEP_KINDS } from './pipeline-step-kinds.js'
import type { TPipelineStepKind } from './pipeline-step-kinds.types.js'

describe('PIPELINE_STEP_KINDS', () => {
  it('holds every kind of a step of a pipeline', () => {
    expectTypeOf<(typeof PIPELINE_STEP_KINDS)[number]>().toEqualTypeOf<TPipelineStepKind>()
  })
})

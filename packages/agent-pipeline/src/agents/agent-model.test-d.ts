import { describe, expectTypeOf, it } from 'vitest'

import type { TAnthropicModelPath } from './agent-model.types.js'

describe('TAnthropicModelPath', () => {
  it('rejects a model that Anthropic does not serve', () => {
    expectTypeOf<TAnthropicModelPath>().not.toEqualTypeOf<string>()
    expectTypeOf<'anthropic/claude-opus-55'>().not.toExtend<TAnthropicModelPath>()
  })
})

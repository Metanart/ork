import { describe, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'

import type { documentKindPresetSchema } from './document-kind-presets.schemas.js'
import type { TDocumentKindPreset } from './document-kind-presets.types.js'

describe('documentKindPresetSchema', () => {
  it('accepts every preset that the type of the built preset allows', () => {
    expectTypeOf<TDocumentKindPreset>().toExtend<z.input<typeof documentKindPresetSchema>>()
  })

  it('accepts no preset that the type of the built preset rejects', () => {
    expectTypeOf<z.output<typeof documentKindPresetSchema>>().toExtend<TDocumentKindPreset>()
  })
})

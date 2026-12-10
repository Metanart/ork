import { describe, expectTypeOf, it } from 'vitest'

import type { TWrittenDocumentKind } from './document-kinds.types.js'
import type { WRITTEN_DOCUMENT_KINDS } from './written-document-kinds.js'

describe('WRITTEN_DOCUMENT_KINDS', () => {
  it('holds every document kind that can be written', () => {
    expectTypeOf<(typeof WRITTEN_DOCUMENT_KINDS)[number]>().toEqualTypeOf<TWrittenDocumentKind>()
  })
})

import { describe, it } from 'vitest'

import { buildDocumentKindPreset } from './build-document-kind-preset.js'

describe('buildDocumentKindPreset', () => {
  it('rejects the reference, which has no form', () => {
    // @ts-expect-error
    buildDocumentKindPreset('reference')
  })
})

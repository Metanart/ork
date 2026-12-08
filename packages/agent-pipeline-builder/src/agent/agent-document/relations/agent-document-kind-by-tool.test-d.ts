import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentDocumentKindByTool } from './agent-document-kind-by-tool.types.js'

describe('TAgentDocumentKindByTool', () => {
  it('names the findings as the document that the verdict requires', () => {
    expectTypeOf<TAgentDocumentKindByTool['submit-verdict']>().toEqualTypeOf<'findings'>()
  })

  it('names no document that finishing requires', () => {
    expectTypeOf<TAgentDocumentKindByTool['finish-document']>().toEqualTypeOf<never>()
  })
})

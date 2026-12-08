import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentDocumentKindByPipelineTool } from './agent-document-kind-by-pipeline-tool.types.js'

describe('TAgentDocumentKindByPipelineTool', () => {
  it('names the findings as the document that the verdict requires', () => {
    expectTypeOf<TAgentDocumentKindByPipelineTool['submit-verdict']>().toEqualTypeOf<'findings'>()
  })

  it('names no document that finishing requires', () => {
    expectTypeOf<TAgentDocumentKindByPipelineTool['finish-document']>().toEqualTypeOf<never>()
  })
})

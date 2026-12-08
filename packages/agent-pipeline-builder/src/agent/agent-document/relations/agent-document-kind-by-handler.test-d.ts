import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentDocumentKindByHandler } from './agent-document-kind-by-handler.types.js'

describe('TAgentDocumentKindByHandler', () => {
  it('names the handover as the document that the checkpoint update requires', () => {
    expectTypeOf<TAgentDocumentKindByHandler['update-checkpoint']>().toEqualTypeOf<'handover'>()
  })
})

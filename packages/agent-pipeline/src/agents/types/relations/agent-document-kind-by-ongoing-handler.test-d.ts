import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentDocumentKindByOngoingHandler } from './agent-document-kind-by-ongoing-handler.types.js'

describe('TAgentDocumentKindByOngoingHandler', () => {
  it('names the handover as the document that the checkpoint update requires', () => {
    expectTypeOf<
      TAgentDocumentKindByOngoingHandler['update-checkpoint']
    >().toEqualTypeOf<'handover'>()
  })
})

import { describe, expectTypeOf, it } from 'vitest'

import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type { TAgentVerdict } from '../verdicts/agent-verdicts.types.js'

import type {
  TFinishDocumentToolInput,
  TFinishDocumentToolOutput,
  TSubmitVerdictToolInput,
  TSubmitVerdictToolOutput
} from './agent-tool-contracts.types.js'

describe('the types of the tool contracts', () => {
  it('gives the input of the tool that finishes a document a written document kind', () => {
    expectTypeOf<TFinishDocumentToolInput>().toEqualTypeOf<{
      documentKind: TWrittenDocumentKind
    }>()
  })

  it('gives the output of the tool that finishes a document its flag and its problems', () => {
    expectTypeOf<TFinishDocumentToolOutput>().toEqualTypeOf<{
      isFinished: boolean
      problems: string[]
    }>()
  })

  it('gives the input of the tool that submits a verdict a verdict', () => {
    expectTypeOf<TSubmitVerdictToolInput>().toEqualTypeOf<{ verdict: TAgentVerdict }>()
  })

  it('gives the output of the tool that submits a verdict its flag and its problems', () => {
    expectTypeOf<TSubmitVerdictToolOutput>().toEqualTypeOf<{
      isSubmitted: boolean
      problems: string[]
    }>()
  })
})

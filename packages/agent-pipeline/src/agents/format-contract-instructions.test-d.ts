import { describe, expectTypeOf, it } from 'vitest'

import { formatContractInstructions } from './format-contract-instructions.js'

type TFormattedDocuments = Parameters<typeof formatContractInstructions>[0]

describe('formatContractInstructions', () => {
  it('accepts every kind of document with a form', () => {
    expectTypeOf([
      { kind: 'report', title: 'The report' },
      { kind: 'handover', title: 'The handover' },
      { kind: 'findings', title: 'The findings' },
      { kind: 'diagnosis', title: 'The diagnosis' }
    ] as const).toExtend<TFormattedDocuments>()
  })

  it('rejects every kind of document without a form', () => {
    expectTypeOf([{ kind: 'task', title: 'The task' }] as const).not.toExtend<TFormattedDocuments>()
    expectTypeOf([{ kind: 'plan', title: 'The plan' }] as const).not.toExtend<TFormattedDocuments>()
    expectTypeOf([
      { kind: 'analysis', title: 'The analysis' }
    ] as const).not.toExtend<TFormattedDocuments>()
    expectTypeOf([
      { kind: 'design', title: 'The design' }
    ] as const).not.toExtend<TFormattedDocuments>()
    expectTypeOf([
      { kind: 'reference', title: 'The reference' }
    ] as const).not.toExtend<TFormattedDocuments>()
  })
})

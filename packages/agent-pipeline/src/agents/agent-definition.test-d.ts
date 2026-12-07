import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentMatrix } from './agent-definition.types.js'

type TValueByRole = { readonly developer: 'developer value'; readonly reviewer: 'reviewer value' }

const DEVELOPER_ROW = {
  logic: 'developer value',
  ui: 'developer value',
  database: 'developer value'
} as const
const REVIEWER_ROW = {
  logic: 'reviewer value',
  ui: 'reviewer value',
  database: 'reviewer value'
} as const

describe('TAgentMatrix', () => {
  it('accepts a value of its role for every role and specialty', () => {
    expectTypeOf({ developer: DEVELOPER_ROW, reviewer: REVIEWER_ROW }).toExtend<
      TAgentMatrix<TValueByRole>
    >()
  })

  it('requires every role', () => {
    expectTypeOf({ developer: DEVELOPER_ROW }).not.toExtend<TAgentMatrix<TValueByRole>>()
  })

  it('requires every specialty', () => {
    expectTypeOf({
      developer: { logic: 'developer value', ui: 'developer value' },
      reviewer: REVIEWER_ROW
    } as const).not.toExtend<TAgentMatrix<TValueByRole>>()
  })

  it('requires the value of the role', () => {
    expectTypeOf({ developer: REVIEWER_ROW, reviewer: REVIEWER_ROW }).not.toExtend<
      TAgentMatrix<TValueByRole>
    >()
  })
})

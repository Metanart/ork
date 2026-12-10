import type { TLimit, TLimitUnit } from '../types/limit.types.js'

export const LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  'input-token-count': 'token',
  'output-token-count': 'token',
  cost: 'microdollar',
  'nested-scope-count': 'count',
  'repeated-scope-count': 'count'
} as const satisfies Readonly<Record<TLimit, TLimitUnit>>

import type { TScope } from '../../scope/types/scope.types.js'
import type { TLimit } from '../types/limit.types.js'

export const LIMITS_BY_SCOPE = {
  task: [
    'duration',
    'token-count',
    'input-token-count',
    'output-token-count',
    'cost',
    'nested-scope-count',
    'repeated-scope-count'
  ],
  session: [
    'duration',
    'token-count',
    'input-token-count',
    'output-token-count',
    'cost',
    'nested-scope-count',
    'repeated-scope-count'
  ],
  step: [
    'duration',
    'token-count',
    'input-token-count',
    'output-token-count',
    'cost',
    'nested-scope-count'
  ],
  tool: ['duration', 'output-token-count']
} as const satisfies Readonly<Record<TScope, readonly TLimit[]>>

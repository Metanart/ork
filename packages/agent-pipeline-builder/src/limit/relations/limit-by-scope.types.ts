import type { TScope } from '../../scope/types/scope.types.js'

import type { LIMITS_BY_SCOPE } from './limit-by-scope.js'

export type TLimitByScope = {
  readonly [GScope in TScope]: (typeof LIMITS_BY_SCOPE)[GScope][number]
}

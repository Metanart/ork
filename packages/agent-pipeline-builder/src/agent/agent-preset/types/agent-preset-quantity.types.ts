import type { TAgentPresetViolation } from './agent-preset-violation.types.js'

export type TAgentPresetQuantity = Omit<
  Extract<TAgentPresetViolation, { readonly code: 'number-out-of-range' }>,
  'code'
>

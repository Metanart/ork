import type { TAgentPresetViolation } from './agent-preset-violation.types.js'

export type TAgentPresetChoice = Omit<
  Extract<TAgentPresetViolation, { readonly code: 'value-not-allowed' }>,
  'code'
>

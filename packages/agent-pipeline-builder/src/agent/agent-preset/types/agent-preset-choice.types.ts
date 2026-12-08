import type { TAgentPresetViolation } from './agent-preset-violation.types.js'

export type TAgentPresetChoice = Omit<TAgentPresetViolation, 'code'>

import type { TAgentPresetChoice } from '../types/agent-preset-choice.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

export function listAgentPresetChoiceViolations(
  choices: readonly TAgentPresetChoice[]
): readonly TAgentPresetViolation[] {
  return choices
    .filter((choice) => !choice.allowedValues.includes(choice.value))
    .map((choice) => ({ code: 'value-not-allowed', ...choice }))
}

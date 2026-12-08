import type { TAgentPresetQuantity } from '../types/agent-preset-quantity.types.js'
import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

export function listAgentPresetQuantityViolations(
  quantities: readonly TAgentPresetQuantity[]
): readonly TAgentPresetViolation[] {
  return quantities.flatMap((quantity): readonly TAgentPresetViolation[] => {
    if (!Number.isInteger(quantity.value)) {
      return [{ code: 'number-not-whole', path: quantity.path, value: quantity.value }]
    }
    if (quantity.value < quantity.minimum || quantity.value > quantity.maximum) {
      return [{ code: 'number-out-of-range', ...quantity }]
    }
    return []
  })
}

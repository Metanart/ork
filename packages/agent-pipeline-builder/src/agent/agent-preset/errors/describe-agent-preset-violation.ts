import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

export function describeAgentPresetViolation(violation: TAgentPresetViolation): string {
  const place = violation.path.join('.')

  switch (violation.code) {
    case 'value-not-allowed':
      return `${place}: "${violation.value}" is not among [${violation.allowedValues.join(', ')}]`
    case 'value-missing':
      return `${place}: is missing`
    case 'number-not-whole':
      return `${place}: ${String(violation.value)} is not a whole number`
    case 'number-out-of-range':
      return `${place}: ${String(violation.value)} is not within ${String(violation.minimum)}..${String(violation.maximum)}`
  }
}

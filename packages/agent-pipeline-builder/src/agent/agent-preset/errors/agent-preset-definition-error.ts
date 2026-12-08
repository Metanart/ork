import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

import { describeAgentPresetViolation } from './describe-agent-preset-violation.js'

export class AgentPresetDefinitionError extends Error {
  readonly code = 'invalid-agent-preset-definition'
  readonly presetName: string
  readonly violations: readonly TAgentPresetViolation[]

  constructor(presetName: string, violations: readonly TAgentPresetViolation[]) {
    super(
      [
        `The agent preset "${presetName}" cannot be built from its definition:`,
        ...violations.map((violation) => describeAgentPresetViolation(violation))
      ].join('\n')
    )
    this.name = 'AgentPresetDefinitionError'
    this.presetName = presetName
    this.violations = violations
  }
}

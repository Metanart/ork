import type { TAgentPresetViolation } from '../types/agent-preset-violation.types.js'

export class AgentPresetDefinitionError extends Error {
  readonly code = 'invalid-agent-preset-definition'
  readonly presetName: string
  readonly violations: readonly TAgentPresetViolation[]

  constructor(presetName: string, violations: readonly TAgentPresetViolation[]) {
    super(
      [
        `The definition of the agent preset "${presetName}" breaks the relations:`,
        ...violations.map(
          (violation) =>
            `${violation.path.join('.')}: "${violation.value}" is not among [${violation.allowedValues.join(', ')}]`
        )
      ].join('\n')
    )
    this.name = 'AgentPresetDefinitionError'
    this.presetName = presetName
    this.violations = violations
  }
}

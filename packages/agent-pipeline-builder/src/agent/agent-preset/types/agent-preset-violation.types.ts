export type TAgentPresetViolation = {
  readonly code: 'value-not-allowed'
  readonly path: readonly (string | number)[]
  readonly value: string
  readonly allowedValues: readonly string[]
}

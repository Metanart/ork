export type TAgentPresetViolation =
  | {
      readonly code: 'value-not-allowed'
      readonly path: readonly (string | number)[]
      readonly value: string
      readonly allowedValues: readonly string[]
    }
  | {
      readonly code: 'value-missing'
      readonly path: readonly (string | number)[]
    }
  | {
      readonly code: 'number-not-whole'
      readonly path: readonly (string | number)[]
      readonly value: number
    }
  | {
      readonly code: 'number-out-of-range'
      readonly path: readonly (string | number)[]
      readonly value: number
      readonly minimum: number
      readonly maximum: number
    }

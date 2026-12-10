import type { TLimitInstructionsResolveParameters } from './limits.types.js'

export function resolveLimitInstructions<GLimit extends string>(
  parameters: TLimitInstructionsResolveParameters<GLimit>
): readonly (string | null)[] {
  return parameters.limits.map((limit) => {
    if (parameters.limitSettings[limit] === null) {
      return null
    }

    const customInstructions = parameters.customInstructions[limit]

    if (customInstructions !== undefined) {
      return customInstructions
    }

    return parameters.defaultInstructions[limit]
  })
}

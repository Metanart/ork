import type { TLimitInstructionsResolveParameters } from '../../shared/limits/limits.types.js'
import { resolveLimitInstructions } from '../../shared/limits/resolve-limit-instructions.js'

export function resolvePipelineScopeLimitInstructions<GLimit extends string>(
  parameters: Omit<TLimitInstructionsResolveParameters<GLimit>, 'customInstructions'>
): readonly string[] {
  return resolveLimitInstructions<GLimit>({ ...parameters, customInstructions: {} }).filter(
    (limitInstructions) => limitInstructions !== null
  )
}

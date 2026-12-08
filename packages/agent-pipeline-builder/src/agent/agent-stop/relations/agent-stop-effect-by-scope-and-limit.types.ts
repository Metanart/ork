import type { AGENT_STOP_EFFECTS_BY_SCOPE_AND_LIMIT } from './agent-stop-effect-by-scope-and-limit.js'

export type TAgentStopEffectByScopeAndLimit = {
  readonly [GScope in keyof typeof AGENT_STOP_EFFECTS_BY_SCOPE_AND_LIMIT]: {
    readonly [
      GLimit in keyof (typeof AGENT_STOP_EFFECTS_BY_SCOPE_AND_LIMIT)[GScope]
    ]: (typeof AGENT_STOP_EFFECTS_BY_SCOPE_AND_LIMIT)[GScope][GLimit] extends readonly (infer GEffect)[]
      ? GEffect
      : never
  }
}

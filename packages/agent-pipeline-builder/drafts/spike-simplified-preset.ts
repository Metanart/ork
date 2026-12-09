import type { AGENT_LIMITS_BY_SCOPE } from '../src/agent/agent-limit/relations/agent-limit-by-scope.js'
import type { AGENT_SPECIALIZATIONS_BY_ROLE } from '../src/agent/agent-specialization/relations/agent-specialization-by-role.js'
import type { AGENT_STOP_EFFECTS_BY_LIMIT } from '../src/agent/agent-stop/relations/agent-stop-effect-by-limit.js'
import type { AGENT_STOP_EFFECTS_BY_SCOPE } from '../src/agent/agent-stop/relations/agent-stop-effect-by-scope.js'
import type { AGENT_STOP_EFFECT_EXCEPTIONS } from '../src/agent/agent-stop/relations/agent-stop-effect-exception.js'

type TScope = 'session' | 'step' | 'tool'
type TRole = keyof typeof AGENT_SPECIALIZATIONS_BY_ROLE
type TLimit = keyof typeof AGENT_STOP_EFFECTS_BY_LIMIT

type TLimitOf<GScope extends TScope> = (typeof AGENT_LIMITS_BY_SCOPE)[GScope][number]

type TEffectOf<GScope extends TScope, GLimit extends TLimit> = Exclude<
  Extract<
    (typeof AGENT_STOP_EFFECTS_BY_SCOPE)[GScope][number],
    (typeof AGENT_STOP_EFFECTS_BY_LIMIT)[GLimit][number]
  >,
  Extract<
    (typeof AGENT_STOP_EFFECT_EXCEPTIONS)[number],
    { scope: GScope; limit: GLimit }
  >['effect']
>

type TLimits = {
  readonly [GScope in TScope]?: {
    readonly [GLimit in TLimitOf<GScope>]?: {
      readonly value: number
      readonly effect: TEffectOf<GScope, GLimit>
      readonly warnAtPercent?: number
    }
  }
}

type TFinalStep =
  | { readonly kind: 'leave-stopped' }
  | { readonly kind: 'escalate' }
  | { readonly kind: 'start-next-from-handover' }

type TNextStep =
  | TFinalStep
  | { readonly kind: 'wait-for-resume' }
  | {
      readonly kind: 'retry'
      readonly maximumRetryCount: number
      readonly whenExhausted: TFinalStep
    }

type TStopPolicy = {
  readonly runningAction:
    | { readonly kind: 'let-finish'; readonly gracePeriodMilliseconds: number }
    | { readonly kind: 'drop' }
  readonly handover: 'write' | 'reconstruct' | 'none'
  readonly partialResult: 'keep' | 'discard'
  readonly undo?: 'roll-back-to-checkpoint' | 'compensate-actions'
  readonly next: TNextStep
}

type TFailurePolicy = {
  readonly undo?: 'roll-back-to-checkpoint' | 'compensate-actions'
  readonly next: Exclude<TNextStep, { kind: 'wait-for-resume' }>
}

type TPreset = {
  [GRole in TRole]: {
    readonly name: string
    readonly role: GRole
    readonly specializations: readonly (typeof AGENT_SPECIALIZATIONS_BY_ROLE)[GRole][number][]
    readonly limits?: TLimits
    readonly onStop?: { readonly [GScope in TScope]?: TStopPolicy }
    readonly onFailure?: { readonly [GScope in TScope]?: TFailurePolicy }
  }
}[TRole]

export const validPreset = {
  name: 'backend-developer',
  role: 'developer',
  specializations: ['backend', 'database'],
  limits: {
    session: {
      'token-count': { value: 150_000, effect: 'end-after-current', warnAtPercent: 80 },
      duration: { value: 1_800_000, effect: 'end-after-current' }
    },
    step: { 'output-token-count': { value: 16_000, effect: 'truncate-current' } },
    tool: { duration: { value: 60_000, effect: 'interrupt-current' } }
  },
  onStop: {
    session: {
      runningAction: { kind: 'let-finish', gracePeriodMilliseconds: 30_000 },
      handover: 'write',
      partialResult: 'keep',
      next: { kind: 'retry', maximumRetryCount: 2, whenExhausted: { kind: 'escalate' } }
    }
  },
  onFailure: {
    step: { next: { kind: 'retry', maximumRetryCount: 2, whenExhausted: { kind: 'escalate' } } }
  }
} satisfies TPreset

export const case01LimitNotOfScope = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limits: { tool: { cost: { value: 1, effect: 'interrupt-current' } } }
} satisfies TPreset

export const case02EffectIsException = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limits: { step: { cost: { value: 1_000, effect: 'end-after-current' } } }
} satisfies TPreset

export const case03SecondRetry = {
  name: 'case',
  role: 'developer',
  specializations: [],
  onFailure: {
    step: {
      next: {
        kind: 'retry',
        maximumRetryCount: 2,
        whenExhausted: { kind: 'retry', maximumRetryCount: 1, whenExhausted: { kind: 'escalate' } }
      }
    }
  }
} satisfies TPreset

export const case04RetryWithoutCount = {
  name: 'case',
  role: 'developer',
  specializations: [],
  onFailure: { step: { next: { kind: 'retry', whenExhausted: { kind: 'escalate' } } } }
} satisfies TPreset

export const case05KeepAndDiscardTogether = {
  name: 'case',
  role: 'developer',
  specializations: [],
  onStop: {
    session: {
      runningAction: { kind: 'drop' },
      handover: 'none',
      partialResult: ['keep', 'discard'],
      next: { kind: 'leave-stopped' }
    }
  }
} satisfies TPreset

export const case06SameLimitTwice = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limits: {
    session: {
      duration: { value: 1, effect: 'end-after-current' },
      duration: { value: 2, effect: 'end-after-current' }
    }
  }
} satisfies TPreset

import type { AGENT_HANDLERS_BY_MODE } from '../src/agent/agent-handler/relations/agent-handler-by-mode.js'
import type { AGENT_HANDLERS_BY_SCOPE } from '../src/agent/agent-handler/relations/agent-handler-by-scope.js'
import type { AGENT_HANDLERS_BY_TRIGGER } from '../src/agent/agent-handler/relations/agent-handler-by-trigger.js'
import type { AGENT_HANDLER_PARAMETERS_BY_HANDLER } from '../src/agent/agent-handler/relations/agent-handler-parameter-by-handler.js'
import type { AGENT_SPECIALIZATIONS_BY_ROLE } from '../src/agent/agent-specialization/relations/agent-specialization-by-role.js'
import type { AGENT_STOP_EFFECTS_BY_LIMIT } from '../src/agent/agent-stop/relations/agent-stop-effect-by-limit.js'
import type { AGENT_STOP_EFFECTS_BY_SCOPE } from '../src/agent/agent-stop/relations/agent-stop-effect-by-scope.js'
import type { AGENT_STOP_EFFECT_EXCEPTIONS } from '../src/agent/agent-stop/relations/agent-stop-effect-exception.js'
import type { AGENT_STOP_MODES_BY_EFFECT } from '../src/agent/agent-stop/relations/agent-stop-mode-by-effect.js'
import type { AGENT_STOP_MODES_BY_SCOPE } from '../src/agent/agent-stop/relations/agent-stop-mode-by-scope.js'
import type { LIMITS_BY_SCOPE } from '../src/limit/relations/limit-by-scope.js'

type TScope = 'session' | 'step' | 'tool'
type TRole = keyof typeof AGENT_SPECIALIZATIONS_BY_ROLE
type TLimit = keyof typeof AGENT_STOP_EFFECTS_BY_LIMIT
type TEffect = keyof typeof AGENT_STOP_MODES_BY_EFFECT
type TMode = keyof typeof AGENT_HANDLERS_BY_MODE
type TTrigger = keyof typeof AGENT_HANDLERS_BY_TRIGGER
type THandler = keyof typeof AGENT_HANDLER_PARAMETERS_BY_HANDLER

type TLimitOf<GScope extends TScope> = (typeof LIMITS_BY_SCOPE)[GScope][number]

type TExceptionEffect<GScope extends TScope, GLimit extends TLimit> = Extract<
  (typeof AGENT_STOP_EFFECT_EXCEPTIONS)[number],
  { scope: GScope; limit: GLimit }
>['effect']

type TEffectOf<GScope extends TScope, GLimit extends TLimit> = Exclude<
  Extract<
    (typeof AGENT_STOP_EFFECTS_BY_SCOPE)[GScope][number],
    (typeof AGENT_STOP_EFFECTS_BY_LIMIT)[GLimit][number]
  >,
  TExceptionEffect<GScope, GLimit>
>

type TModeOf<GScope extends TScope, GEffect extends TEffect> = Extract<
  (typeof AGENT_STOP_MODES_BY_SCOPE)[GScope][number],
  (typeof AGENT_STOP_MODES_BY_EFFECT)[GEffect][number]
>

type THandlerOfTrigger<GScope extends TScope, GTrigger extends TTrigger> = Extract<
  (typeof AGENT_HANDLERS_BY_SCOPE)[GScope][number],
  (typeof AGENT_HANDLERS_BY_TRIGGER)[GTrigger][number]
>

type THandlerOfMode<GScope extends TScope, GMode extends TMode> = Extract<
  (typeof AGENT_HANDLERS_BY_SCOPE)[GScope][number],
  (typeof AGENT_HANDLERS_BY_MODE)[GMode][number]
>

type THandlerEntry<GHandler extends THandler> = {
  [GName in GHandler]: { readonly handler: GName } & {
    readonly [GParameter in (typeof AGENT_HANDLER_PARAMETERS_BY_HANDLER)[GName][number]]: number
  }
}[GHandler]

type TLimitRule = {
  [GScope in TScope]: {
    [GLimit in TLimitOf<GScope>]: {
      [GEffect in TEffectOf<GScope, GLimit>]: {
        [GMode in TModeOf<GScope, GEffect>]: {
          readonly scope: GScope
          readonly limit: GLimit
          readonly value: number
          readonly effect: GEffect
          readonly mode: GMode
          readonly thresholdHandlers?: readonly (THandlerEntry<
            THandlerOfTrigger<GScope, 'threshold'>
          > & { readonly thresholdPercent: number })[]
          readonly intervalHandlers?: readonly (THandlerEntry<
            THandlerOfTrigger<GScope, 'interval'>
          > & { readonly interval: number })[]
          readonly stopHandlers?: readonly THandlerEntry<THandlerOfTrigger<GScope, 'stop'>>[]
          readonly afterStopHandlers?: readonly THandlerEntry<THandlerOfMode<GScope, GMode>>[]
        }
      }[TModeOf<GScope, GEffect>]
    }[TEffectOf<GScope, GLimit>]
  }[TLimitOf<GScope>]
}[TScope]

type TFailureRules = {
  readonly [GScope in TScope]?: {
    readonly afterFailureHandlers: readonly THandlerEntry<
      THandlerOfTrigger<GScope, 'after-failure'>
    >[]
  }
}

type TPreset = {
  [GRole in TRole]: {
    readonly name: string
    readonly role: GRole
    readonly specializations: readonly (typeof AGENT_SPECIALIZATIONS_BY_ROLE)[GRole][number][]
    readonly limitRules?: readonly TLimitRule[]
    readonly failureRules?: TFailureRules
  }
}[TRole]

export const validPreset = {
  name: 'backend-developer',
  role: 'developer',
  specializations: ['backend', 'database'],
  limitRules: [
    {
      scope: 'session',
      limit: 'token-count',
      value: 150_000,
      effect: 'end-after-current',
      mode: 'stop',
      thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 80 }],
      intervalHandlers: [{ handler: 'update-checkpoint', interval: 20_000 }],
      stopHandlers: [
        { handler: 'let-running-action-finish', gracePeriodMilliseconds: 30_000 },
        { handler: 'write-handover' },
        { handler: 'record-stop' }
      ],
      afterStopHandlers: [
        { handler: 'check-consistency' },
        { handler: 'retry', maximumRetryCount: 2 },
        { handler: 'escalate' }
      ]
    },
    { scope: 'tool', limit: 'duration', value: 60_000, effect: 'interrupt-current', mode: 'stop' }
  ],
  failureRules: {
    step: {
      afterFailureHandlers: [{ handler: 'retry', maximumRetryCount: 2 }, { handler: 'escalate' }]
    }
  }
} satisfies TPreset

export const case01SpecializationNotOfRole = {
  name: 'manager',
  role: 'manager',
  specializations: ['backend']
} satisfies TPreset

export const case02LimitNotOfScope = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    { scope: 'tool', limit: 'cost', value: 1, effect: 'interrupt-current', mode: 'stop' }
  ]
} satisfies TPreset

export const case03EffectNotOfLimit = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'nested-scope-count',
      value: 40,
      effect: 'interrupt-current',
      mode: 'stop'
    }
  ]
} satisfies TPreset

export const case04EffectIsException = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    { scope: 'step', limit: 'cost', value: 1_000, effect: 'end-after-current', mode: 'stop' }
  ]
} satisfies TPreset

export const case05ModeNotOfEffect = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'duration',
      value: 1_000,
      effect: 'interrupt-current',
      mode: 'pause'
    }
  ]
} satisfies TPreset

export const case06StopHandlerOfOtherTrigger = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'duration',
      value: 1_000,
      effect: 'end-after-current',
      mode: 'stop',
      stopHandlers: [{ handler: 'retry', maximumRetryCount: 1 }]
    }
  ]
} satisfies TPreset

export const case07AfterStopHandlerOfOtherMode = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'duration',
      value: 1_000,
      effect: 'end-after-current',
      mode: 'pause',
      afterStopHandlers: [{ handler: 'retry', maximumRetryCount: 1 }]
    }
  ]
} satisfies TPreset

export const case08MissingParameter = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'duration',
      value: 1_000,
      effect: 'end-after-current',
      mode: 'stop',
      afterStopHandlers: [{ handler: 'retry' }]
    }
  ]
} satisfies TPreset

export const case09ParameterOfOtherHandler = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'duration',
      value: 1_000,
      effect: 'end-after-current',
      mode: 'stop',
      afterStopHandlers: [{ handler: 'escalate', maximumRetryCount: 2 }]
    }
  ]
} satisfies TPreset

export const case10HandlerNotOfScope = {
  name: 'case',
  role: 'developer',
  specializations: [],
  failureRules: {
    tool: { afterFailureHandlers: [{ handler: 'start-next-from-handover' }] }
  }
} satisfies TPreset

export const case11SecondRetry = {
  name: 'case',
  role: 'developer',
  specializations: [],
  failureRules: {
    step: {
      afterFailureHandlers: [
        { handler: 'retry', maximumRetryCount: 2 },
        { handler: 'retry', maximumRetryCount: 1 }
      ]
    }
  }
} satisfies TPreset

export const case12NumberOutOfRange = {
  name: 'case',
  role: 'developer',
  specializations: [],
  limitRules: [
    {
      scope: 'session',
      limit: 'duration',
      value: -5,
      effect: 'end-after-current',
      mode: 'stop',
      thresholdHandlers: [{ handler: 'warn-before-stop', thresholdPercent: 250 }]
    }
  ]
} satisfies TPreset

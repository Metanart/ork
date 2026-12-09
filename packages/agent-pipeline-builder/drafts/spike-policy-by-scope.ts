import type { AGENT_HANDLERS_BY_SCOPE } from '../src/agent/agent-handler/relations/agent-handler-by-scope.js'
import type { AGENT_STOP_MODES_BY_SCOPE } from '../src/agent/agent-stop/relations/agent-stop-mode-by-scope.js'

type TScope = 'session' | 'step' | 'tool'
type THandlerOf<GScope extends TScope> = (typeof AGENT_HANDLERS_BY_SCOPE)[GScope][number]
type TModeOf<GScope extends TScope> = (typeof AGENT_STOP_MODES_BY_SCOPE)[GScope][number]

type TWhenHandler<
  GScope extends TScope,
  GHandler extends string,
  GOption
> = GHandler extends THandlerOf<GScope> ? GOption : never

type TWhenMode<GScope extends TScope, GMode extends string, GOption> = GMode extends TModeOf<GScope>
  ? GOption
  : never

type TFinalStep<GScope extends TScope> =
  | { readonly kind: 'leave-stopped' }
  | TWhenHandler<GScope, 'escalate', { readonly kind: 'escalate' }>
  | TWhenHandler<
      GScope,
      'start-next-from-handover',
      { readonly kind: 'start-next-from-handover' }
    >

type TNextStep<GScope extends TScope> =
  | TFinalStep<GScope>
  | TWhenMode<GScope, 'pause', { readonly kind: 'wait-for-resume' }>
  | TWhenHandler<
      GScope,
      'retry',
      {
        readonly kind: 'retry'
        readonly maximumRetryCount: number
        readonly whenExhausted: TFinalStep<GScope>
      }
    >

type TStopPolicy<GScope extends TScope> = {
  readonly runningAction:
    | TWhenHandler<
        GScope,
        'let-running-action-finish',
        { readonly kind: 'let-finish'; readonly gracePeriodMilliseconds: number }
      >
    | TWhenHandler<GScope, 'drop-incomplete-action', { readonly kind: 'drop' }>
  readonly handover:
    | 'none'
    | TWhenHandler<GScope, 'write-handover', 'write'>
    | TWhenHandler<GScope, 'reconstruct-handover', 'reconstruct'>
  readonly partialResult:
    | TWhenHandler<GScope, 'keep-partial-result', 'keep'>
    | TWhenHandler<GScope, 'discard-result', 'discard'>
  readonly undo?:
    | TWhenHandler<GScope, 'roll-back-to-checkpoint', 'roll-back-to-checkpoint'>
    | TWhenHandler<GScope, 'compensate-actions', 'compensate-actions'>
  readonly next: TNextStep<GScope>
}

type TOnStop = { readonly [GScope in TScope]?: TStopPolicy<GScope> }

export const validOnStop = {
  session: {
    runningAction: { kind: 'let-finish', gracePeriodMilliseconds: 30_000 },
    handover: 'reconstruct',
    partialResult: 'keep',
    next: { kind: 'retry', maximumRetryCount: 2, whenExhausted: { kind: 'start-next-from-handover' } }
  },
  step: {
    runningAction: { kind: 'drop' },
    handover: 'write',
    partialResult: 'discard',
    undo: 'roll-back-to-checkpoint',
    next: { kind: 'wait-for-resume' }
  },
  tool: {
    runningAction: { kind: 'let-finish', gracePeriodMilliseconds: 5_000 },
    handover: 'none',
    partialResult: 'discard',
    next: { kind: 'retry', maximumRetryCount: 1, whenExhausted: { kind: 'escalate' } }
  }
} satisfies TOnStop

export const case01ToolWritesHandover = {
  tool: {
    runningAction: { kind: 'let-finish', gracePeriodMilliseconds: 5_000 },
    handover: 'write',
    partialResult: 'discard',
    next: { kind: 'leave-stopped' }
  }
} satisfies TOnStop

export const case02ToolWaitsForResume = {
  tool: {
    runningAction: { kind: 'let-finish', gracePeriodMilliseconds: 5_000 },
    handover: 'none',
    partialResult: 'discard',
    next: { kind: 'wait-for-resume' }
  }
} satisfies TOnStop

export const case03StepReconstructsHandover = {
  step: {
    runningAction: { kind: 'drop' },
    handover: 'reconstruct',
    partialResult: 'keep',
    next: { kind: 'leave-stopped' }
  }
} satisfies TOnStop

export const case04ToolDropsIncompleteAction = {
  tool: {
    runningAction: { kind: 'drop' },
    handover: 'none',
    partialResult: 'discard',
    next: { kind: 'leave-stopped' }
  }
} satisfies TOnStop

export const case05StepStartsNextFromHandover = {
  step: {
    runningAction: { kind: 'drop' },
    handover: 'write',
    partialResult: 'keep',
    next: { kind: 'retry', maximumRetryCount: 2, whenExhausted: { kind: 'start-next-from-handover' } }
  }
} satisfies TOnStop

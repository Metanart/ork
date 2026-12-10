import type { TCommonContinuationHandler } from '../../../../shared/handlers/handlers.types.js'

export type TPipelineStepWorkHandler =
  /** Checks whether the work of the ended agent session is left consistent. */
  | 'check-consistency'
  /** Writes the missing handover afterwards from the journal and the changes of the ended agent session. */
  | 'reconstruct-handover'
  /** Keeps what the agent session did before it ended as its result. */
  | 'keep-partial-result'
  /** Drops what the agent session did before it ended. */
  | 'discard-result'
  /** Returns the work to its last checkpoint. */
  | 'roll-back-to-checkpoint'
  /** Reverses with other actions the actions that a rollback cannot undo. */
  | 'compensate-actions'

export type TPipelineStepContinuationHandler =
  | TCommonContinuationHandler
  /** Continues the stopped agent session from where it stopped, with its own context. */
  | 'resume'
  /** Continues the stopped agent session from where it stopped, with a new instruction. */
  | 'resume-with-instruction'
  /** Starts a new agent session from the handover and the journal of the ended one. */
  | 'start-next-from-handover'

export type TPipelineStepWorkHandlerInstructions = Readonly<
  Record<TPipelineStepWorkHandler, string>
>

export type TPipelineStepContinuationHandlerInstructions = Readonly<
  Record<TPipelineStepContinuationHandler, string>
>

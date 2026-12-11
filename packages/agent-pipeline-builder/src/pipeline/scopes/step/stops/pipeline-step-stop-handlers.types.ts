import type {
  TCommonStopContinuationHandler,
  TCommonStopHandlerSetting,
  TRepeatStopHandlerSetting,
  TStopHandlerSetting,
  TStopHandlerSettings
} from '../../../../shared/stops/stop-handlers.types.js'

export type TPipelineStepStopWorkHandler =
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

export type TPipelineStepStopContinuationHandler =
  | TCommonStopContinuationHandler
  /** Continues the ended agent session from where it ended, with its own context. */
  | 'resume'
  /** Continues the ended agent session from where it ended, with a new instruction. */
  | 'resume-with-instruction'
  /** Starts a new agent session from the handover and the journal of the ended one. */
  | 'start-next-from-handover'

export type TPipelineStepStopWorkHandlerInstructions = Readonly<
  Record<TPipelineStepStopWorkHandler, string | null>
>

export type TPipelineStepStopContinuationHandlerInstructions = Readonly<
  Record<TPipelineStepStopContinuationHandler, string | null>
>

export type TPipelineStepStopHandlerSetting =
  | TCommonStopHandlerSetting
  | TStopHandlerSetting<TPipelineStepStopWorkHandler>
  | TRepeatStopHandlerSetting<'resume' | 'start-next-from-handover'>
  | (TRepeatStopHandlerSetting<'resume-with-instruction'> & {
      /** The instruction that the continued agent session gets. */
      instruction: string
    })

export type TPipelineStepStopHandlerSettings = TStopHandlerSettings<TPipelineStepStopHandlerSetting>

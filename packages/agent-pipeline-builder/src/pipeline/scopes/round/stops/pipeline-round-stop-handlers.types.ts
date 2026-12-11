import type {
  TCommonStopContinuationHandler,
  TCommonStopHandlerSetting,
  TStopHandlerSettings
} from '../../../../shared/stops/stop-handlers.types.js'

export type TPipelineRoundStopContinuationHandler = TCommonStopContinuationHandler

export type TPipelineRoundStopHandlerSetting = TCommonStopHandlerSetting

export type TPipelineRoundStopHandlerSettings =
  TStopHandlerSettings<TPipelineRoundStopHandlerSetting>

import type {
  TCommonStopContinuationHandler,
  TCommonStopHandlerSetting,
  TStopHandlerSettings
} from '../../../../shared/stops/stop-handlers.types.js'

export type TPipelineCycleStopContinuationHandler = TCommonStopContinuationHandler

export type TPipelineCycleStopHandlerSetting = TCommonStopHandlerSetting

export type TPipelineCycleStopHandlerSettings =
  TStopHandlerSettings<TPipelineCycleStopHandlerSetting>

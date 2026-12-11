import type {
  TCommonStopContinuationHandler,
  TCommonStopHandlerSetting,
  TStopHandlerSettings
} from '../../../../shared/stops/stop-handlers.types.js'

export type TPipelineStopContinuationHandler = TCommonStopContinuationHandler

export type TPipelineStopHandlerSetting = TCommonStopHandlerSetting

export type TPipelineStopHandlerSettings = TStopHandlerSettings<TPipelineStopHandlerSetting>

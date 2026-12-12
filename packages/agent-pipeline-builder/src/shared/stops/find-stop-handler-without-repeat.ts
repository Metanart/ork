import { STOP_HANDLER_TRIGGERS } from './stop-handler-triggers.js'
import type {
  TStopHandlerPosition,
  TStopHandlerSetting,
  TStopHandlerSettings
} from './stop-handlers.types.js'

function isRepeatSetting(setting: TStopHandlerSetting<string>): boolean {
  return 'maximumRepeatCount' in setting
}

function lacksItsRepeat(
  setting: TStopHandlerSetting<string>,
  handlerIndex: number,
  settings: readonly TStopHandlerSetting<string>[]
): boolean {
  if (setting.runCondition === 'repeats-remain') {
    return !settings.slice(handlerIndex).some(isRepeatSetting)
  }

  if (setting.runCondition === 'repeats-exhausted') {
    return !settings.slice(0, handlerIndex).some(isRepeatSetting)
  }

  return false
}

export function findStopHandlerWithoutRepeat(
  stopHandlers: TStopHandlerSettings<TStopHandlerSetting<string>>
): TStopHandlerPosition | undefined {
  for (const trigger of STOP_HANDLER_TRIGGERS) {
    const handlerIndex = stopHandlers[trigger].findIndex(lacksItsRepeat)

    if (handlerIndex !== -1) {
      return { trigger, handlerIndex }
    }
  }

  return undefined
}

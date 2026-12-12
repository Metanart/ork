import type { TCommonStopHandlerSetting, TStopHandlerSettings } from './stop-handlers.types.js'

const ESCALATE_ALWAYS = [
  { handler: 'escalate', runCondition: 'always' }
] as const satisfies readonly TCommonStopHandlerSetting[]

export const ESCALATING_STOP_HANDLERS = {
  'after-stop': ESCALATE_ALWAYS,
  'after-failure': ESCALATE_ALWAYS,
  'after-incomplete-end': ESCALATE_ALWAYS
} as const satisfies TStopHandlerSettings<TCommonStopHandlerSetting>

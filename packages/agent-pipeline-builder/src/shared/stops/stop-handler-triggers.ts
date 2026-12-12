import type { TStopHandlerTrigger } from './stop-handlers.types.js'

export const STOP_HANDLER_TRIGGERS = [
  'after-stop',
  'after-failure',
  'after-incomplete-end'
] as const satisfies readonly TStopHandlerTrigger[]

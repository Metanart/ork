import type { THandler } from '../../../handler/types/handler.types.js'

export type TAfterStopHandlerWarnings = Readonly<Partial<Record<THandler, string>>>

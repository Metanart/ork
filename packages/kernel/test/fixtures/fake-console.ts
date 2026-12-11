import { vi } from 'vitest'

import type { TLogLevel } from '../../src/logger/logger.js'

export interface IConsoleCall {
  readonly level: TLogLevel
  readonly values: readonly unknown[]
}

export function installFakeConsole(): readonly IConsoleCall[] {
  const calls: IConsoleCall[] = []
  const createRecordingMethod =
    (level: TLogLevel) =>
    (...values: unknown[]): void => {
      calls.push({ level, values })
    }
  vi.stubGlobal('console', {
    debug: createRecordingMethod('debug'),
    info: createRecordingMethod('info'),
    warn: createRecordingMethod('warn'),
    error: createRecordingMethod('error'),
    log: () => {},
    trace: () => {}
  })
  return calls
}

export function installFailingConsole(): void {
  const fail = (): never => {
    throw new Error('console failed')
  }
  vi.stubGlobal('console', {
    debug: fail,
    info: fail,
    warn: fail,
    error: fail,
    log: fail,
    trace: fail
  })
}

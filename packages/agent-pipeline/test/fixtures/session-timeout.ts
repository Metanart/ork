import { vi } from 'vitest'

export interface ISessionTimeoutStub {
  readonly requestedDurations: readonly number[]
  expire(): void
}

export function stubSessionTimeout(): ISessionTimeoutStub {
  const controller = new AbortController()
  const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal)
  return {
    get requestedDurations() {
      return timeoutSpy.mock.calls.map(([duration]) => duration)
    },
    expire: () => {
      controller.abort(new DOMException('The session ran out of time', 'TimeoutError'))
    }
  }
}

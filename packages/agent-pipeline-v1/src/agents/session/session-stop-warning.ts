import type { RequestContext } from '@mastra/core/request-context'

const STOP_WARNING_SENT_KEY = 'isStopWarningSent'

export function markStopWarningSent(requestContext: RequestContext): void {
  requestContext.set(STOP_WARNING_SENT_KEY, true)
}

export function isStopWarningSent(requestContext: RequestContext): boolean {
  return requestContext.get(STOP_WARNING_SENT_KEY) === true
}

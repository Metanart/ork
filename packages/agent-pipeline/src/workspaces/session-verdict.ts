import type { RequestContext } from '@mastra/core/request-context'

import type { TSessionVerdict } from './session-verdict.types.js'

export const SESSION_VERDICTS = ['approve', 'request-changes'] as const

const SESSION_VERDICT_KEY = 'sessionVerdict'

class SessionVerdict {
  #verdict: TSessionVerdict | undefined

  submit(verdict: TSessionVerdict): void {
    this.#verdict = verdict
  }

  read(): TSessionVerdict | undefined {
    return this.#verdict
  }
}

export function addSessionVerdict(requestContext: RequestContext): void {
  requestContext.set(SESSION_VERDICT_KEY, new SessionVerdict())
}

function readSessionVerdictRecord(requestContext: RequestContext): SessionVerdict {
  const sessionVerdict = requestContext.get(SESSION_VERDICT_KEY)
  if (sessionVerdict instanceof SessionVerdict) {
    return sessionVerdict
  }
  const createdSessionVerdict = new SessionVerdict()
  requestContext.set(SESSION_VERDICT_KEY, createdSessionVerdict)
  return createdSessionVerdict
}

export function submitSessionVerdict(
  requestContext: RequestContext,
  verdict: TSessionVerdict
): void {
  readSessionVerdictRecord(requestContext).submit(verdict)
}

export function readSessionVerdict(requestContext: RequestContext): TSessionVerdict | undefined {
  return readSessionVerdictRecord(requestContext).read()
}

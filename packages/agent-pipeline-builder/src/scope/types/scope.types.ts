import type { SCOPE_PHASES, SCOPES } from '../const/scope.js'

export type TScope = (typeof SCOPES)[number]

export type TScopePhase = (typeof SCOPE_PHASES)[number]

export type TScopeOutcome =
  /** Went through all its phases. */
  | 'finished'
  /** Was stopped before it finished. */
  | 'stopped'
  /** Never started because it was not admitted. */
  | 'skipped'
  /** Ended with an error. */
  | 'failed'

export type TScopeStatus =
  /** Does the work of its phase. */
  | 'running'
  /** Waits for an outside event and goes on by itself when it comes. */
  | 'waiting'
  /** Was paused between the scopes inside it and goes on only when it is resumed. */
  | 'paused'
  /** Went through its closing and will not go on. */
  | 'ended'

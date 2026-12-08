import type { AGENT_SCOPE_PHASES, AGENT_SCOPES } from '../const/agent-scope.js'

export type TAgentScope = (typeof AGENT_SCOPES)[number]

export type TAgentScopePhase = (typeof AGENT_SCOPE_PHASES)[number]

export type TAgentScopeOutcome =
  /** Went through all its phases. */
  | 'finished'
  /** Was stopped before it finished. */
  | 'stopped'
  /** Never started because it was not admitted. */
  | 'skipped'
  /** Ended with an error. */
  | 'failed'

export type TAgentScopeStatus =
  /** Does the work of its phase. */
  | 'running'
  /** Waits for an outside event and goes on by itself when it comes. */
  | 'waiting'
  /** Was paused between the scopes inside it and goes on only when it is resumed. */
  | 'paused'
  /** Went through its closing and will not go on. */
  | 'ended'

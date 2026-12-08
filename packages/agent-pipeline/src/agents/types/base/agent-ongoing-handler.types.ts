export type TAgentOngoingHandler =
  /** Reminds the scope to update its handover, so that a stop of any kind loses at most one interval of work. */
  'update-checkpoint'

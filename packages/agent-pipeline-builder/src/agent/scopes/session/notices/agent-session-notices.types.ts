export type TAgentSessionNotice =
  /** Tells the agent ahead that it will be stopped, so that it finishes what it is doing and reports. */
  | 'warn-before-stop'
  /** Reminds the agent to update its handover, so that a stop of any kind loses at most one interval of work. */
  | 'update-checkpoint'
  /** Lets the stopped agent write its report and handover from a reserved budget. */
  | 'write-handover'

export type TAgentSessionNoticeTrigger =
  /** A limit of the session or of a scope above it reaches its warning threshold before the stop. */
  | 'threshold'
  /** A limit of the session or of a scope above it grows by a set amount, whether a stop comes or not. */
  | 'interval'
  /** The session is stopped. */
  | 'stop'

export type TAgentSessionNoticeTriggerByNotice = Readonly<
  Record<TAgentSessionNotice, TAgentSessionNoticeTrigger>
>

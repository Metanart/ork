export type TAgentVerdict =
  /** The work can go on as it is. */
  | 'approved'
  /** The work has to be changed before it goes on. */
  | 'changes-required'

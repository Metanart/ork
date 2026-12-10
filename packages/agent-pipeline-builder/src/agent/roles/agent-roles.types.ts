export type TAgentRole =
  /** Writes and changes code and its tests. */
  | 'developer'
  /** Reviews changes and reports problems. Does not change code. */
  | 'reviewer'
  /** Designs the structure of the system and records the decisions. */
  | 'architect'
  /** Splits the work into tasks, assigns them and tracks their progress. */
  | 'manager'

export type TAgentRoleInstructions = Readonly<Record<TAgentRole, string>>

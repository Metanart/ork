/** The level a limit counts and the aftermath of a limit lands on. */
export type TAgentScope =
  /** The task as a whole: its workflow runs, its journal and the sessions it may still spend. */
  | 'task'
  /** One run of an agent, from the prompt to its last step. */
  | 'session'
  /** One model call with the tool calls of its answer. */
  | 'step'
  /** One call of a tool that the model made in its answer. */
  | 'tool'

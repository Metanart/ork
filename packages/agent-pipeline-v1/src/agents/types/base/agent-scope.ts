export const AGENT_SCOPES = [
  /** The task as a whole: its workflow runs, its journal and the sessions it may still spend. */
  'task',
  /** One run of an agent, from the prompt to its last step. */
  'session',
  /** One model call with the tool calls of its answer. */
  'step',
  /** One call of a tool that the model made in its answer. */
  'tool'
] as const

export const AGENT_SCOPE_PHASES = [
  /** Gathers what the scope needs: its input, context, resources and settings. */
  'preparation',
  /** Checks whether the scope may start: its limits, budget and permissions. */
  'admission',
  /** The scope does its work: runs the scopes inside it or carries out its action. */
  'execution',
  /** The scope forms its result: an answer, a report, a handover or an output. */
  'completion',
  /** Records the result and the usage of the scope, hands the result to the scope above and releases its resources. Every scope goes through it, however it ends. */
  'closing'
] as const

export const AGENT_SCOPE_NAMES: Readonly<Record<(typeof AGENT_SCOPES)[number], string>> = {
  task: 'this task',
  session: 'this session',
  step: 'this step',
  tool: 'this tool call'
}

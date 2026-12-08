import type { TAgentScope } from './agent-scope.types.js'

/** What may follow in a step from the effect of a limit. */
export type TStepAftermath =
  /** The model never sees the result of its last tool call. */
  | 'last-result-unseen'
  /** A tool call in a cut answer is incomplete and is not run. */
  | 'cut-tool-call-not-run'
  /** An interrupted tool call may leave its operation half done. */
  | 'tool-operation-half-done'

/** What may follow in a session from the effect of a limit. */
export type TSessionAftermath =
  /** No report and no handover is written, so the next session does not know what is done. */
  | 'handover-missing'
  /** The session ends without its status or verdict. */
  | 'result-missing'
  /** The session ends with an error instead of a result. */
  | 'session-ends-with-error'
  /** The session goes on with an error instead of a tool result: the model tries another way, repeats the call or loops. */
  | 'session-continues-after-error'
  /** The session goes on with partial data: the model decides on part of it or spends steps to read the rest. */
  | 'session-continues-on-partial-data'

/** What may follow for the task from the effect of a limit. */
export type TTaskAftermath =
  /** The files of the work stay inconsistent: code without tests, a broken import, one of several related files changed. */
  | 'work-left-inconsistent'
  /** The cut session counts towards the sessions of the task, so a later run has fewer left. */
  | 'task-sessions-spent'
  /** The tokens of lost work are paid. A next session that starts after the prompt cache expired pays its input in full. */
  | 'tokens-wasted'

export type TLimitAftermathByScope = {
  readonly task: TTaskAftermath
  readonly session: TSessionAftermath
  readonly step: TStepAftermath
}

/** What may follow from the effect of a limit, on any level. */
export type TLimitAftermath = TLimitAftermathByScope[TAgentScope]

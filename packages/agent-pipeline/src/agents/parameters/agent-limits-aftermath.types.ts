/** What may follow from the effect of a limit. */
export type TLimitAftermath =
  /** The result of the last action is never seen. */
  | 'last-result-unseen'
  /** An action cut before it was complete is not carried out. */
  | 'incomplete-action-not-run'
  /** An interrupted action may leave its change half done. */
  | 'action-half-done'
  /** No report and no handover is written, so whoever continues does not know what is done. */
  | 'handover-missing'
  /** The unit ends without its result. */
  | 'result-missing'
  /** The unit ends with an error instead of a result. */
  | 'ends-with-error'
  /** The work goes on with an error instead of a result: the model tries another way, repeats the action or loops. */
  | 'continues-after-error'
  /** The work goes on with partial data: the model decides on part of it or spends steps to read the rest. */
  | 'continues-on-partial-data'
  /** The files of the work stay inconsistent: code without tests, a broken import, one of several related files changed. */
  | 'work-left-inconsistent'
  /** The stopped unit counts towards the budget of the unit above it, so less is left for later. */
  | 'budget-spent'
  /** The tokens of lost work are paid. A later start after the prompt cache expired pays its input in full. */
  | 'tokens-wasted'

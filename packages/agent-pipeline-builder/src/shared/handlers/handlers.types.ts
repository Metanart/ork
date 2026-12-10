export type TCommonContinuationHandler =
  /** Starts the nested scope again from its preparation, with the same or other settings. */
  | 'retry'
  /** Hands the nested scope to whoever is above, a human or an agent, with its report and the cause of its end. */
  | 'escalate'

export type THandlerTrigger =
  /** The nested scope has ended after its stop. */
  | 'after-stop'
  /** The nested scope has ended with an error. */
  | 'after-failure'

export type THandlerRunCondition =
  /** Runs every time its trigger comes. */
  | 'always'
  /** Runs every time its trigger comes, while the retry has repeats left. */
  | 'retries-remain'
  /** Runs only once the retry before it in the list has no repeats left. */
  | 'retries-exhausted'

export type TRetryHandlerParameter =
  /** How many times the retry may start the nested scope again. */
  'maximumRetryCount'

export type TAgentSessionCompactionDefinition = {
  thresholdRatio?: number
}

export type TAgentSessionCompactionSetting = {
  /**
   * Input tokens of a step. Before a step whose input would reach the threshold, the conversation is replaced with its summary.
   * The instructions of the agent and its tools stay as they are.
   */
  threshold: number
  /** What the model is told when it writes the summary. */
  instructions: string | null
}

export const AGENT_PIPELINE_TOOL_NAMES = [
  /** Finishes a document of the session after checking it, so that it can no longer be changed. */
  'finish-document',
  /** Submits the verdict of a reviewer on finished findings, so that it can no longer be changed. */
  'submit-verdict'
] as const

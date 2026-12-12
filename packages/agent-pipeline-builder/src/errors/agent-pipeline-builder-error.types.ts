export type TAgentPipelineBuilderErrorCode =
  /** The form of a document kind that is given to a builder without a config has a wrong value, such as a heading of a section that is empty, has several lines, has spaces at its edges or is repeated. */
  | 'invalid-document-kind-form'
  /** A value that is read as a built agent preset is not one: a field is missing, unknown or of a wrong kind. */
  | 'invalid-agent-preset'
  /** A value that is read as a built document kind preset is not one: a field is missing, unknown or of a wrong kind. */
  | 'invalid-document-kind-preset'
  /** The output directory has no preset index: nothing was built into it, or an older builder built it. */
  | 'preset-index-not-found'
  /** The preset index is not one: a field is missing, unknown or of a wrong kind, or a written document kind is not named. */
  | 'invalid-preset-index'
  /** A file that the preset index names is not there, or a file of the output directory cannot be read as JSON. */
  | 'preset-file-not-read'
  /** An agent has a tool that works on its documents, and the agent writes no documents. */
  | 'agent-tool-without-documents'
  /** Two cycles of a pipeline have the same name. */
  | 'pipeline-cycle-name-repeated'
  /** A cycle of a pipeline is given the result of a step of a cycle that does not come before it. */
  | 'pipeline-earlier-cycle-not-found'
  /** A step of a pipeline names an agent preset that is not built. */
  | 'pipeline-agent-preset-not-found'
  /** The agent of a step of a pipeline does not have a tool that the kind of the step needs. */
  | 'pipeline-step-agent-without-tool'
  /** The agent of a step of a pipeline does not write the result document of the step. */
  | 'pipeline-step-agent-without-result-document'
  /** A step of a pipeline starts a next session from the handover of an agent that does not write a handover. */
  | 'pipeline-step-agent-without-handover'
  /** A stop handler waits for a repeat that its list does not have: no repeat comes at or after a handler that runs while repeats remain, or before a handler that runs once they are exhausted. */
  | 'pipeline-stop-handler-without-repeat'
  /** A value that is read as a built pipeline preset is not one: a field is missing, unknown or of a wrong kind. */
  | 'invalid-pipeline-preset'
  /** No config file is in the working directory or at the given path. */
  | 'config-file-not-found'
  /** The config file is there, but it does not run. */
  | 'config-file-not-loaded'
  /** The config file has no default export, or its default export is not an object. */
  | 'config-file-without-config'
  /** The config has a value of a wrong kind, a number outside its range, an unknown key, a wrong heading of a section, a pipeline without cycles or a name of a preset that is not in kebab case. */
  | 'invalid-config'
  /** The arguments of the command name no command, an unknown command or an unknown option. */
  | 'invalid-command-arguments'

export type TAgentPipelineBuilderErrorDetails = Readonly<Record<string, string>>

export type TAgentPipelineBuilderErrorProblem = {
  /** The keys and the indexes that lead from the checked value to the wrong one. Empty when the checked value itself is wrong. */
  path: readonly (string | number)[]
  code: string
  message: string
}

export type TAgentPipelineBuilderErrorParameters = {
  code: TAgentPipelineBuilderErrorCode
  message: string
  details: TAgentPipelineBuilderErrorDetails
  problems?: readonly TAgentPipelineBuilderErrorProblem[]
  cause?: unknown
}

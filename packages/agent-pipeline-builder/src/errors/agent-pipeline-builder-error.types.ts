export type TAgentPipelineBuilderErrorCode =
  /** The name of an agent preset cannot be the name of its file. */
  | 'invalid-agent-preset-name'
  /** No config file is in the working directory or at the given path. */
  | 'config-file-not-found'
  /** The config file is there, but it does not run. */
  | 'config-file-not-loaded'
  /** The config file has no default export, or its default export is not an object. */
  | 'config-file-without-config'
  /** The arguments of the command name no command, an unknown command or an unknown option. */
  | 'invalid-command-arguments'

export type TAgentPipelineBuilderErrorDetails = Readonly<Record<string, string>>

export type TAgentPipelineBuilderErrorParameters = {
  code: TAgentPipelineBuilderErrorCode
  message: string
  details: TAgentPipelineBuilderErrorDetails
  cause?: unknown
}

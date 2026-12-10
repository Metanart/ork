export type TAgentPipelineBuilderCliCommand =
  /** Builds the agent presets of the config file and writes them into the output directory. */
  'build'

export type TAgentPipelineBuilderCliTextWriter = (text: string) => void

export type TAgentPipelineBuilderCliRunParameters = {
  commandArguments: readonly string[]
  workingDirectory: string
  writeOutput: TAgentPipelineBuilderCliTextWriter
  writeError: TAgentPipelineBuilderCliTextWriter
}

export type TAgentPipelineBuilderCliBuildOptions = {
  configFilePath?: string
  outputDirectory?: string
}

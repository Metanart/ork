export type TAgentPipelineBuilderCliCommand =
  /** Builds the presets of the agents and of the document kinds and writes them into the output directory. */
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

export type TAgentPipelineBuilderCliWrittenFilesParameters = {
  title: string
  filePaths: readonly string[]
  outputDirectory: string
  writeOutput: TAgentPipelineBuilderCliTextWriter
}

export type TAgentPresetExportOptions = {
  outputDirectory?: string
  workingDirectory?: string
}

export type TAgentPresetExportResult = {
  outputDirectory: string
  filePaths: readonly string[]
}

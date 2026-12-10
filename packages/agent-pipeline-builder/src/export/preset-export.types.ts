import type { TAgentPreset } from '../agent/presets/agent-presets.types.js'
import type { TDocumentKindPreset } from '../document/presets/document-kind-presets.types.js'

export type TPresetExportOptions = {
  outputDirectory?: string
  workingDirectory?: string
}

export type TPresetExportResult = {
  outputDirectory: string
  agentPresetFilePaths: readonly string[]
  documentKindPresetFilePaths: readonly string[]
}

export type TExportedPresetByName = Readonly<Record<string, TAgentPreset | TDocumentKindPreset>>

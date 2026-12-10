import type { z } from 'zod'

import type { TAgentPreset } from '../agent/presets/agent-presets.types.js'
import type { TAgentPresetByName } from '../config/agent-pipeline-builder-config.types.js'
import type {
  TDocumentKindPreset,
  TDocumentKindPresetByKind
} from '../document/presets/document-kind-presets.types.js'

import type { presetIndexSchema } from './preset-index.schemas.js'

export type TPresetExportOptions = {
  outputDirectory?: string
  workingDirectory?: string
}

/** What the last export wrote into the output directory. A file of the directory that the index does not name is left from an earlier export. */
export type TPresetIndex = z.infer<typeof presetIndexSchema>

export type TPresetExportResult = {
  outputDirectory: string
  agentPresetFilePaths: readonly string[]
  documentKindPresetFilePaths: readonly string[]
  presetIndexFilePath: string
}

export type TPresetLoadOptions = {
  outputDirectory?: string
  workingDirectory?: string
}

export type TPresetLoadResult = {
  outputDirectory: string
  agentPresetByName: TAgentPresetByName
  documentKindPresetByKind: TDocumentKindPresetByKind
}

export type TExportedPresetByName = Readonly<Record<string, TAgentPreset | TDocumentKindPreset>>

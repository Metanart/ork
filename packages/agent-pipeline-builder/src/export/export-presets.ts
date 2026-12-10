import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { TAgentPipelineBuilderConfig } from '../config/agent-pipeline-builder-config.types.js'
import { buildAgentPresetsFromConfig } from '../config/build-agent-presets-from-config.js'
import { buildDocumentKindPresets } from '../document/presets/build-document-kind-presets.js'

import { assertAgentPresetName } from './assert-agent-preset-name.js'
import type {
  TExportedPresetByName,
  TPresetExportOptions,
  TPresetExportResult
} from './preset-export.types.js'
import { DEFAULT_PRESET_OUTPUT_DIRECTORY } from './preset-output-directory.js'

const AGENT_PRESET_DIRECTORY_NAME = 'agents'
const DOCUMENT_KIND_PRESET_DIRECTORY_NAME = 'documents'
const PRESET_FILE_EXTENSION = '.json'
const PRESET_FILE_INDENT_SIZE = 2

function resolveOutputDirectory(
  config: TAgentPipelineBuilderConfig,
  exportOptions: TPresetExportOptions
): string {
  return path.resolve(
    exportOptions.workingDirectory ?? process.cwd(),
    exportOptions.outputDirectory ?? config.outputDirectory ?? DEFAULT_PRESET_OUTPUT_DIRECTORY
  )
}

async function writePresetFiles(
  presetDirectory: string,
  presetByName: TExportedPresetByName
): Promise<readonly string[]> {
  await mkdir(presetDirectory, { recursive: true })

  return Promise.all(
    Object.entries(presetByName).map(async ([presetName, preset]) => {
      const filePath = path.join(presetDirectory, presetName + PRESET_FILE_EXTENSION)
      const fileText = JSON.stringify(preset, null, PRESET_FILE_INDENT_SIZE) + '\n'

      await writeFile(filePath, fileText)

      return filePath
    })
  )
}

export async function exportPresets<GModelName extends string = string>(
  config: TAgentPipelineBuilderConfig<GModelName>,
  exportOptions: TPresetExportOptions = {}
): Promise<TPresetExportResult> {
  const agentPresetByName = buildAgentPresetsFromConfig(config)

  for (const agentPresetName of Object.keys(agentPresetByName)) {
    assertAgentPresetName(agentPresetName)
  }

  const documentKindPresetByKind = buildDocumentKindPresets(config.documentKindForms)
  const outputDirectory = resolveOutputDirectory(config, exportOptions)

  const [agentPresetFilePaths, documentKindPresetFilePaths] = await Promise.all([
    writePresetFiles(path.join(outputDirectory, AGENT_PRESET_DIRECTORY_NAME), agentPresetByName),
    writePresetFiles(
      path.join(outputDirectory, DOCUMENT_KIND_PRESET_DIRECTORY_NAME),
      documentKindPresetByKind
    )
  ])

  return { outputDirectory, agentPresetFilePaths, documentKindPresetFilePaths }
}

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { TAgentPipelineBuilderConfig } from '../config/agent-pipeline-builder-config.types.js'
import { buildAgentPresetsFromConfig } from '../config/build-agent-presets-from-config.js'
import { buildPipelinePresetsFromConfig } from '../config/build-pipeline-presets-from-config.js'
import { WRITTEN_DOCUMENT_KINDS } from '../document/kinds/written-document-kinds.js'
import { buildDocumentKindPresets } from '../document/presets/build-document-kind-presets.js'

import type {
  TExportedPresetByName,
  TPresetExportOptions,
  TPresetExportResult,
  TPresetIndex
} from './preset-export.types.js'
import { DEFAULT_PRESET_OUTPUT_DIRECTORY } from './preset-output-directory.js'
import {
  AGENT_PRESET_DIRECTORY_NAME,
  DOCUMENT_KIND_PRESET_DIRECTORY_NAME,
  PIPELINE_PRESET_DIRECTORY_NAME,
  PRESET_FILE_EXTENSION,
  PRESET_INDEX_FILE_NAME
} from './preset-output-layout.js'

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

async function writeJsonFile(filePath: string, value: unknown): Promise<void> {
  await writeFile(filePath, JSON.stringify(value, null, PRESET_FILE_INDENT_SIZE) + '\n')
}

async function writePresetFiles(
  presetDirectory: string,
  presetByName: TExportedPresetByName
): Promise<readonly string[]> {
  await mkdir(presetDirectory, { recursive: true })

  return Promise.all(
    Object.entries(presetByName).map(async ([presetName, preset]) => {
      const filePath = path.join(presetDirectory, presetName + PRESET_FILE_EXTENSION)

      await writeJsonFile(filePath, preset)

      return filePath
    })
  )
}

export async function exportPresets<GModelName extends string = string>(
  config: TAgentPipelineBuilderConfig<GModelName>,
  exportOptions: TPresetExportOptions = {}
): Promise<TPresetExportResult> {
  const agentPresetByName = buildAgentPresetsFromConfig(config)
  const documentKindPresetByKind = buildDocumentKindPresets(config.documentKindForms)
  const pipelinePresetByName = buildPipelinePresetsFromConfig(config)
  const outputDirectory = resolveOutputDirectory(config, exportOptions)
  const presetIndexFilePath = path.join(outputDirectory, PRESET_INDEX_FILE_NAME)

  const presetIndex: TPresetIndex = {
    agentPresetNames: Object.keys(agentPresetByName),
    pipelinePresetNames: Object.keys(pipelinePresetByName),
    documentKinds: WRITTEN_DOCUMENT_KINDS
  }

  const [agentPresetFilePaths, documentKindPresetFilePaths, pipelinePresetFilePaths] =
    await Promise.all([
      writePresetFiles(path.join(outputDirectory, AGENT_PRESET_DIRECTORY_NAME), agentPresetByName),
      writePresetFiles(
        path.join(outputDirectory, DOCUMENT_KIND_PRESET_DIRECTORY_NAME),
        documentKindPresetByKind
      ),
      writePresetFiles(
        path.join(outputDirectory, PIPELINE_PRESET_DIRECTORY_NAME),
        pipelinePresetByName
      )
    ])

  await writeJsonFile(presetIndexFilePath, presetIndex)

  return {
    outputDirectory,
    agentPresetFilePaths,
    documentKindPresetFilePaths,
    pipelinePresetFilePaths,
    presetIndexFilePath
  }
}

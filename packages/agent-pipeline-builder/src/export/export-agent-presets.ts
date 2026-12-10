import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { TAgentPreset } from '../agent/presets/agent-presets.types.js'
import type { TAgentPipelineBuilderConfig } from '../config/agent-pipeline-builder-config.types.js'
import { buildAgentPresetsFromConfig } from '../config/build-agent-presets-from-config.js'

import type {
  TAgentPresetExportOptions,
  TAgentPresetExportResult
} from './agent-preset-export.types.js'
import { DEFAULT_AGENT_PRESET_OUTPUT_DIRECTORY } from './agent-preset-output-directory.js'
import { assertAgentPresetName } from './assert-agent-preset-name.js'

const AGENT_PRESET_FILE_EXTENSION = '.json'
const AGENT_PRESET_FILE_INDENT_SIZE = 2

function resolveOutputDirectory(
  config: TAgentPipelineBuilderConfig,
  exportOptions: TAgentPresetExportOptions
): string {
  return path.resolve(
    exportOptions.workingDirectory ?? process.cwd(),
    exportOptions.outputDirectory ?? config.outputDirectory ?? DEFAULT_AGENT_PRESET_OUTPUT_DIRECTORY
  )
}

async function writeAgentPresetFile(
  outputDirectory: string,
  agentPresetName: string,
  agentPreset: TAgentPreset
): Promise<string> {
  const filePath = path.join(outputDirectory, agentPresetName + AGENT_PRESET_FILE_EXTENSION)
  const fileText = JSON.stringify(agentPreset, null, AGENT_PRESET_FILE_INDENT_SIZE) + '\n'

  await writeFile(filePath, fileText)

  return filePath
}

export async function exportAgentPresets<GModelName extends string = string>(
  config: TAgentPipelineBuilderConfig<GModelName>,
  exportOptions: TAgentPresetExportOptions = {}
): Promise<TAgentPresetExportResult> {
  const agentPresetEntries = Object.entries(buildAgentPresetsFromConfig(config))

  for (const [agentPresetName] of agentPresetEntries) {
    assertAgentPresetName(agentPresetName)
  }

  const outputDirectory = resolveOutputDirectory(config, exportOptions)

  await mkdir(outputDirectory, { recursive: true })

  const filePaths = await Promise.all(
    agentPresetEntries.map(([agentPresetName, agentPreset]) =>
      writeAgentPresetFile(outputDirectory, agentPresetName, agentPreset)
    )
  )

  return { outputDirectory, filePaths }
}

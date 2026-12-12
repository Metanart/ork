import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { TAgentPreset } from '../agent/presets/agent-presets.types.js'
import { parseAgentPreset } from '../agent/presets/parse-agent-preset.js'
import type { TWrittenDocumentKind } from '../document/kinds/document-kinds.types.js'
import { WRITTEN_DOCUMENT_KINDS } from '../document/kinds/written-document-kinds.js'
import type {
  TDocumentKindPreset,
  TDocumentKindPresetByKind
} from '../document/presets/document-kind-presets.types.js'
import { parseDocumentKindPreset } from '../document/presets/parse-document-kind-preset.js'
import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'
import { buildErrorProblems } from '../errors/build-error-problems.js'
import { parsePipelinePreset } from '../pipeline/presets/parse-pipeline-preset.js'
import type { TPipelinePreset } from '../pipeline/presets/pipeline-presets.types.js'
import { isMissingFileError } from '../shared/files/is-missing-file-error.js'

import type { TPresetIndex, TPresetLoadOptions, TPresetLoadResult } from './preset-export.types.js'
import { presetIndexSchema } from './preset-index.schemas.js'
import { DEFAULT_PRESET_OUTPUT_DIRECTORY } from './preset-output-directory.js'
import {
  AGENT_PRESET_DIRECTORY_NAME,
  DOCUMENT_KIND_PRESET_DIRECTORY_NAME,
  PIPELINE_PRESET_DIRECTORY_NAME,
  PRESET_FILE_EXTENSION,
  PRESET_INDEX_FILE_NAME
} from './preset-output-layout.js'

async function readFileTextIfExists(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, 'utf8')
  } catch (error) {
    if (isMissingFileError(error)) {
      return null
    }

    throw new AgentPipelineBuilderError({
      code: 'preset-file-not-read',
      message: 'The file of the output directory cannot be read.',
      details: { filePath },
      cause: error
    })
  }
}

function parseJsonFileText(fileText: string, filePath: string): unknown {
  try {
    const value: unknown = JSON.parse(fileText)

    return value
  } catch (error) {
    throw new AgentPipelineBuilderError({
      code: 'preset-file-not-read',
      message: 'The file of the output directory is not JSON.',
      details: { filePath },
      cause: error
    })
  }
}

async function readPresetFile(filePath: string): Promise<unknown> {
  const fileText = await readFileTextIfExists(filePath)

  if (fileText === null) {
    throw new AgentPipelineBuilderError({
      code: 'preset-file-not-read',
      message: 'The preset index names a preset, and its file is not there.',
      details: { filePath }
    })
  }

  return parseJsonFileText(fileText, filePath)
}

async function loadPresetIndex(outputDirectory: string): Promise<TPresetIndex> {
  const filePath = path.join(outputDirectory, PRESET_INDEX_FILE_NAME)
  const fileText = await readFileTextIfExists(filePath)

  if (fileText === null) {
    throw new AgentPipelineBuilderError({
      code: 'preset-index-not-found',
      message: 'The output directory has no preset index: build the presets into it.',
      details: { outputDirectory }
    })
  }

  const parseResult = presetIndexSchema.safeParse(parseJsonFileText(fileText, filePath))

  if (parseResult.success) {
    return parseResult.data
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-preset-index',
    message: 'The file is not a preset index that this version of the builder writes.',
    details: { filePath },
    problems: buildErrorProblems(parseResult.error.issues)
  })
}

async function loadAgentPreset(
  outputDirectory: string,
  agentPresetName: string
): Promise<TAgentPreset> {
  const filePath = path.join(
    outputDirectory,
    AGENT_PRESET_DIRECTORY_NAME,
    agentPresetName + PRESET_FILE_EXTENSION
  )

  return parseAgentPreset(await readPresetFile(filePath), { filePath })
}

async function loadPipelinePreset(
  outputDirectory: string,
  pipelinePresetName: string
): Promise<TPipelinePreset> {
  const filePath = path.join(
    outputDirectory,
    PIPELINE_PRESET_DIRECTORY_NAME,
    pipelinePresetName + PRESET_FILE_EXTENSION
  )

  return parsePipelinePreset(await readPresetFile(filePath), { filePath })
}

async function loadDocumentKindPreset(
  outputDirectory: string,
  documentKind: TWrittenDocumentKind
): Promise<TDocumentKindPreset> {
  const filePath = path.join(
    outputDirectory,
    DOCUMENT_KIND_PRESET_DIRECTORY_NAME,
    documentKind + PRESET_FILE_EXTENSION
  )
  const documentKindPreset = parseDocumentKindPreset(await readPresetFile(filePath), { filePath })

  if (documentKindPreset.kind === documentKind) {
    return documentKindPreset
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-document-kind-preset',
    message: 'The value is not a document kind preset that this version of the builder writes.',
    details: { filePath },
    problems: [
      {
        path: ['kind'],
        code: 'custom',
        message: 'The kind of a document kind preset is the name of its file.'
      }
    ]
  })
}

async function loadPresetEntriesInOrder<GPresetName extends string, GPreset>(
  presetNames: readonly GPresetName[],
  loadPreset: (presetName: GPresetName) => Promise<GPreset>
): Promise<(readonly [GPresetName, GPreset])[]> {
  const settledPresetEntries = await Promise.allSettled(
    presetNames.map(async (presetName): Promise<readonly [GPresetName, GPreset]> => [
      presetName,
      await loadPreset(presetName)
    ])
  )

  return settledPresetEntries.map((settledPresetEntry) => {
    if (settledPresetEntry.status === 'rejected') {
      throw settledPresetEntry.reason
    }

    return settledPresetEntry.value
  })
}

export async function loadPresets(
  loadOptions: TPresetLoadOptions = {}
): Promise<TPresetLoadResult> {
  const outputDirectory = path.resolve(
    loadOptions.workingDirectory ?? process.cwd(),
    loadOptions.outputDirectory ?? DEFAULT_PRESET_OUTPUT_DIRECTORY
  )
  const presetIndex = await loadPresetIndex(outputDirectory)

  const agentPresetEntries = await loadPresetEntriesInOrder(
    presetIndex.agentPresetNames,
    (agentPresetName) => loadAgentPreset(outputDirectory, agentPresetName)
  )
  const documentKindPresetEntries = await loadPresetEntriesInOrder(
    WRITTEN_DOCUMENT_KINDS,
    (documentKind) => loadDocumentKindPreset(outputDirectory, documentKind)
  )
  const pipelinePresetEntries = await loadPresetEntriesInOrder(
    presetIndex.pipelinePresetNames,
    (pipelinePresetName) => loadPipelinePreset(outputDirectory, pipelinePresetName)
  )

  return {
    outputDirectory,
    agentPresetByName: Object.fromEntries(agentPresetEntries),
    documentKindPresetByKind: Object.fromEntries(
      documentKindPresetEntries
    ) as TDocumentKindPresetByKind,
    pipelinePresetByName: Object.fromEntries(pipelinePresetEntries)
  }
}

import { stat } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'
import { isMissingFileError } from '../shared/files/is-missing-file-error.js'

import type {
  TAgentPipelineBuilderConfig,
  TAgentPipelineBuilderConfigLoadOptions,
  TAgentPipelineBuilderConfigLoadResult
} from './agent-pipeline-builder-config.types.js'
import { AGENT_PIPELINE_BUILDER_CONFIG_FILE_NAMES } from './agent-pipeline-builder-config-file-names.js'
import { assertAgentPipelineBuilderConfig } from './assert-agent-pipeline-builder-config.js'

async function isExistingFile(filePath: string): Promise<boolean> {
  try {
    const fileStats = await stat(filePath)

    return fileStats.isFile()
  } catch (error) {
    if (isMissingFileError(error)) {
      return false
    }

    throw error
  }
}

async function resolveGivenConfigFilePath(
  workingDirectory: string,
  givenConfigFilePath: string
): Promise<string> {
  const configFilePath = path.resolve(workingDirectory, givenConfigFilePath)

  if (await isExistingFile(configFilePath)) {
    return configFilePath
  }

  throw new AgentPipelineBuilderError({
    code: 'config-file-not-found',
    message: 'No config file is at the given path.',
    details: { configFilePath }
  })
}

async function findConfigFilePath(workingDirectory: string): Promise<string> {
  const candidateFilePaths = AGENT_PIPELINE_BUILDER_CONFIG_FILE_NAMES.map((configFileName) =>
    path.join(workingDirectory, configFileName)
  )
  const candidateFileExistences = await Promise.all(candidateFilePaths.map(isExistingFile))
  const configFilePath = candidateFilePaths.find(
    (_candidateFilePath, candidateIndex) => candidateFileExistences[candidateIndex] === true
  )

  if (configFilePath !== undefined) {
    return configFilePath
  }

  throw new AgentPipelineBuilderError({
    code: 'config-file-not-found',
    message: 'No config file is in the working directory.',
    details: { workingDirectory }
  })
}

async function importConfigFile(configFilePath: string): Promise<unknown> {
  try {
    const configModule: unknown = await import(pathToFileURL(configFilePath).href)

    return configModule
  } catch (error) {
    throw new AgentPipelineBuilderError({
      code: 'config-file-not-loaded',
      message: 'The config file does not run.',
      details: { configFilePath },
      cause: error
    })
  }
}

function isObject(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readConfigOfModule(
  configModule: unknown,
  configFilePath: string
): TAgentPipelineBuilderConfig {
  if (typeof configModule === 'object' && configModule !== null && 'default' in configModule) {
    const config = configModule.default

    if (isObject(config)) {
      assertAgentPipelineBuilderConfig(config, { configFilePath })

      return config
    }
  }

  throw new AgentPipelineBuilderError({
    code: 'config-file-without-config',
    message: 'The default export of the config file is the config, and it is an object.',
    details: { configFilePath }
  })
}

export async function loadAgentPipelineBuilderConfig(
  loadOptions: TAgentPipelineBuilderConfigLoadOptions = {}
): Promise<TAgentPipelineBuilderConfigLoadResult> {
  const workingDirectory = loadOptions.workingDirectory ?? process.cwd()
  const configFilePath =
    loadOptions.configFilePath === undefined
      ? await findConfigFilePath(workingDirectory)
      : await resolveGivenConfigFilePath(workingDirectory, loadOptions.configFilePath)
  const configModule = await importConfigFile(configFilePath)

  return { config: readConfigOfModule(configModule, configFilePath), configFilePath }
}

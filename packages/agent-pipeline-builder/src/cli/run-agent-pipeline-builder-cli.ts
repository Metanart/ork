import path from 'node:path'
import { parseArgs } from 'node:util'

import { loadAgentPipelineBuilderConfig } from '../config/load-agent-pipeline-builder-config.js'
import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'
import { exportPresets } from '../export/export-presets.js'

import type {
  TAgentPipelineBuilderCliBuildOptions,
  TAgentPipelineBuilderCliCommand,
  TAgentPipelineBuilderCliRunParameters,
  TAgentPipelineBuilderCliWrittenFilesParameters
} from './agent-pipeline-builder-cli.types.js'
import { AGENT_PIPELINE_BUILDER_CLI_USAGE } from './agent-pipeline-builder-cli-usage.js'

const BUILD_COMMAND: TAgentPipelineBuilderCliCommand = 'build'
const SUCCESS_EXIT_CODE = 0
const FAILURE_EXIT_CODE = 1
const WHOLE_VALUE_PROBLEM_PATH = '(the whole value)'

function parseCommandArguments(commandArguments: readonly string[]) {
  try {
    return parseArgs({
      args: [...commandArguments],
      options: {
        'output-directory': { type: 'string' },
        config: { type: 'string' },
        help: { type: 'boolean' }
      },
      allowPositionals: true,
      strict: true
    })
  } catch (error) {
    throw new AgentPipelineBuilderError({
      code: 'invalid-command-arguments',
      message: 'The command has an unknown option or an option without its value.',
      details: { commandArguments: commandArguments.join(' ') },
      cause: error
    })
  }
}

function assertBuildCommand(
  commandNames: readonly string[],
  commandArguments: readonly string[]
): void {
  if (commandNames.length === 1 && commandNames[0] === BUILD_COMMAND) {
    return
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-command-arguments',
    message: 'The command is exactly one, and the only command is build.',
    details: { commandArguments: commandArguments.join(' ') }
  })
}

function writeWrittenFiles(parameters: TAgentPipelineBuilderCliWrittenFilesParameters): void {
  const { title, filePaths, outputDirectory, writeOutput } = parameters

  writeOutput(title + ': ' + String(filePaths.length))

  for (const filePath of filePaths) {
    writeOutput('  ' + path.relative(outputDirectory, filePath))
  }
}

async function runBuildCommand(
  buildOptions: TAgentPipelineBuilderCliBuildOptions,
  parameters: TAgentPipelineBuilderCliRunParameters
): Promise<void> {
  const { workingDirectory, writeOutput } = parameters

  const { config, configFilePath } = await loadAgentPipelineBuilderConfig({
    workingDirectory,
    ...(buildOptions.configFilePath === undefined
      ? {}
      : { configFilePath: buildOptions.configFilePath })
  })

  const {
    outputDirectory,
    agentPresetFilePaths,
    documentKindPresetFilePaths,
    pipelinePresetFilePaths,
    presetIndexFilePath
  } = await exportPresets(config, {
    workingDirectory,
    ...(buildOptions.outputDirectory === undefined
      ? {}
      : { outputDirectory: buildOptions.outputDirectory })
  })

  writeOutput('Config file: ' + configFilePath)
  writeOutput('Output directory: ' + outputDirectory)

  writeWrittenFiles({
    title: 'Agent preset files',
    filePaths: agentPresetFilePaths,
    outputDirectory,
    writeOutput
  })

  writeWrittenFiles({
    title: 'Document kind preset files',
    filePaths: documentKindPresetFilePaths,
    outputDirectory,
    writeOutput
  })

  writeWrittenFiles({
    title: 'Pipeline preset files',
    filePaths: pipelinePresetFilePaths,
    outputDirectory,
    writeOutput
  })

  writeOutput('Preset index file: ' + path.relative(outputDirectory, presetIndexFilePath))
}

function writeProblemPath(problemPath: readonly (string | number)[]): string {
  return problemPath.length === 0 ? WHOLE_VALUE_PROBLEM_PATH : problemPath.join('.')
}

function writeAgentPipelineBuilderError(
  error: AgentPipelineBuilderError,
  parameters: TAgentPipelineBuilderCliRunParameters
): void {
  const { writeError } = parameters

  writeError('Error ' + error.code + ': ' + error.message)

  for (const [detailName, detailValue] of Object.entries(error.details)) {
    writeError('  ' + detailName + ': ' + detailValue)
  }

  for (const problem of error.problems) {
    writeError('  ' + writeProblemPath(problem.path) + ': ' + problem.message)
  }

  if (error.code === 'invalid-command-arguments') {
    writeError('')
    writeError(AGENT_PIPELINE_BUILDER_CLI_USAGE)
  }
}

export async function runAgentPipelineBuilderCli(
  parameters: TAgentPipelineBuilderCliRunParameters
): Promise<number> {
  const { commandArguments, writeOutput } = parameters

  try {
    const { values: optionValues, positionals: commandNames } =
      parseCommandArguments(commandArguments)

    if (optionValues.help === true) {
      writeOutput(AGENT_PIPELINE_BUILDER_CLI_USAGE)

      return SUCCESS_EXIT_CODE
    }

    assertBuildCommand(commandNames, commandArguments)

    await runBuildCommand(
      {
        ...(optionValues.config === undefined ? {} : { configFilePath: optionValues.config }),
        ...(optionValues['output-directory'] === undefined
          ? {}
          : { outputDirectory: optionValues['output-directory'] })
      },
      parameters
    )

    return SUCCESS_EXIT_CODE
  } catch (error) {
    if (error instanceof AgentPipelineBuilderError) {
      writeAgentPipelineBuilderError(error, parameters)

      return FAILURE_EXIT_CODE
    }

    throw error
  }
}

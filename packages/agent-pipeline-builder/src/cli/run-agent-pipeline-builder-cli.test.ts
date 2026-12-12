import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { AGENT_PIPELINE_BUILDER_CLI_USAGE } from './agent-pipeline-builder-cli-usage.js'
import { runAgentPipelineBuilderCli } from './run-agent-pipeline-builder-cli.js'

const DEFAULT_CONFIG_FILE_NAME = 'agent-pipeline-builder.config.ts'

const CONFIG_FILE_TEXT = [
  'export default {',
  "  outputDirectory: 'from-config',",
  "  agentPresets: { reviewer: { role: 'reviewer' } }",
  '}',
  ''
].join('\n')

const PIPELINE_CONFIG_FILE_TEXT = [
  'export default {',
  '  pipelinePresets: {',
  "    'develop-and-review': {",
  '      cycles: [',
  '        {',
  "          name: 'develop',",
  '          round: {',
  '            steps: {',
  "              work: { agentPresetName: 'developer', resultDocumentKind: 'report' },",
  "              review: { agentPresetName: 'reviewer' }",
  '            }',
  '          }',
  '        }',
  '      ]',
  '    }',
  '  }',
  '}',
  ''
].join('\n')

describe('runAgentPipelineBuilderCli', () => {
  let workingDirectory: string

  async function runCli(commandArguments: readonly string[]) {
    const outputTexts: string[] = []
    const errorTexts: string[] = []

    const exitCode = await runAgentPipelineBuilderCli({
      commandArguments,
      workingDirectory,
      writeOutput: (text) => {
        outputTexts.push(text)
      },
      writeError: (text) => {
        errorTexts.push(text)
      }
    })

    return { exitCode, output: outputTexts.join('\n'), errorOutput: errorTexts.join('\n') }
  }

  beforeEach(async () => {
    workingDirectory = await mkdtemp(path.join(tmpdir(), 'agent-pipeline-builder-'))
  })

  afterEach(async () => {
    await rm(workingDirectory, { recursive: true, force: true })
  })

  it('builds the agent presets of the config file into the agents directory of its output directory', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    await runCli(['build'])

    const fileNames = await readdir(path.join(workingDirectory, 'from-config', 'agents'))

    expect(fileNames).toStrictEqual(['reviewer.json'])
  })

  it('builds the document kind presets into the documents directory of the output directory', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    await runCli(['build'])

    const fileNames = await readdir(path.join(workingDirectory, 'from-config', 'documents'))

    expect(new Set(fileNames)).toStrictEqual(
      new Set([
        'task.json',
        'plan.json',
        'analysis.json',
        'design.json',
        'diagnosis.json',
        'report.json',
        'handover.json',
        'findings.json'
      ])
    )
  })

  it('returns the exit code 0 after a build', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    const { exitCode } = await runCli(['build'])

    expect(exitCode).toBe(0)
  })

  it('builds into the output directory of the command instead of the one of the config file', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    await runCli(['build', '--output-directory', 'from-command'])

    const entryNames = await readdir(workingDirectory)

    expect(new Set(entryNames)).toStrictEqual(new Set([DEFAULT_CONFIG_FILE_NAME, 'from-command']))
  })

  it('builds from the config file at the path of the command', async () => {
    await mkdir(path.join(workingDirectory, 'configs'))
    await writeFile(path.join(workingDirectory, 'configs', 'custom.config.ts'), CONFIG_FILE_TEXT)

    await runCli(['build', '--config', 'configs/custom.config.ts'])

    const fileNames = await readdir(path.join(workingDirectory, 'from-config', 'agents'))

    expect(fileNames).toStrictEqual(['reviewer.json'])
  })

  it('prints the config file and the output directory after a build', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    const { output } = await runCli(['build'])

    expect(output).toContain(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME))
    expect(output).toContain(path.join(workingDirectory, 'from-config'))
  })

  it('prints the written files of the agent presets with their directory after a build', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    const { output } = await runCli(['build'])

    expect(output).toContain(path.join('agents', 'reviewer.json'))
  })

  it('prints the written files of the document kind presets with their directory after a build', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    const { output } = await runCli(['build'])

    expect(output).toContain(path.join('documents', 'report.json'))
  })

  it('prints the written files of the pipeline presets with their directory after a build', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      PIPELINE_CONFIG_FILE_TEXT
    )

    const { output } = await runCli(['build'])

    expect(output).toContain(path.join('pipelines', 'develop-and-review.json'))
  })

  it('prints the written preset index after a build', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    const { output } = await runCli(['build'])

    expect(output).toContain('Preset index file: presets.json')
  })

  it('prints nothing as an error after a build', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    const { errorOutput } = await runCli(['build'])

    expect(errorOutput).toBe('')
  })

  it('returns the exit code 1 when the build fails', async () => {
    const { exitCode } = await runCli(['build'])

    expect(exitCode).toBe(1)
  })

  it('prints the code and the details of the error when the build fails', async () => {
    const { errorOutput } = await runCli(['build'])

    expect(errorOutput).toContain('config-file-not-found')
    expect(errorOutput).toContain(workingDirectory)
  })

  it('prints every problem of an invalid config with the path to the wrong value', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      [
        'export default {',
        '  outputDirectroy: 42,',
        "  agentPresets: { reviewer: { role: 'reviewer', session: { compaction: { thresholdRatio: 90 } } } }",
        '}',
        ''
      ].join('\n')
    )

    const { errorOutput } = await runCli(['build'])

    expect(errorOutput).toContain('invalid-config')
    expect(errorOutput).toContain('  outputDirectroy: ')
    expect(errorOutput).toContain('  agentPresets.reviewer.session.compaction.thresholdRatio: ')
  })

  it('writes no files for an invalid config', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      "export default { outputDirectory: 'from-config', agentPresets: { reviewer: { role: 'tester' } } }\n"
    )

    await runCli(['build'])

    const fileNames = await readdir(workingDirectory)

    expect(fileNames).toStrictEqual([DEFAULT_CONFIG_FILE_NAME])
  })

  it('prints the help and returns the exit code 0 for the help option', async () => {
    const cliRun = await runCli(['--help'])

    expect(cliRun).toStrictEqual({
      exitCode: 0,
      output: AGENT_PIPELINE_BUILDER_CLI_USAGE,
      errorOutput: ''
    })
  })

  it('builds nothing for the help option', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    await runCli(['build', '--help'])

    const entryNames = await readdir(workingDirectory)

    expect(entryNames).toStrictEqual([DEFAULT_CONFIG_FILE_NAME])
  })

  it.each([
    { caseName: 'no command', commandArguments: [] },
    { caseName: 'an unknown command', commandArguments: ['deploy'] },
    { caseName: 'a second command', commandArguments: ['build', 'deploy'] },
    { caseName: 'an unknown option', commandArguments: ['build', '--unknown-option'] },
    { caseName: 'an option without its value', commandArguments: ['build', '--output-directory'] }
  ])(
    'rejects $caseName with the exit code 1, the error code and the help',
    async ({ commandArguments }) => {
      await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

      const { exitCode, errorOutput } = await runCli(commandArguments)

      expect(exitCode).toBe(1)
      expect(errorOutput).toContain('invalid-command-arguments')
      expect(errorOutput).toContain(AGENT_PIPELINE_BUILDER_CLI_USAGE)
    }
  )

  it('builds nothing when the arguments of the command are rejected', async () => {
    await writeFile(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME), CONFIG_FILE_TEXT)

    await runCli(['build', '--unknown-option'])

    const entryNames = await readdir(workingDirectory)

    expect(entryNames).toStrictEqual([DEFAULT_CONFIG_FILE_NAME])
  })
})

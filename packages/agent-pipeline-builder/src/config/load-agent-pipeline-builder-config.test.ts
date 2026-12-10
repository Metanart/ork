import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { loadAgentPipelineBuilderConfig } from './load-agent-pipeline-builder-config.js'

const DEFAULT_CONFIG_FILE_NAME = 'agent-pipeline-builder.config.ts'

function writeConfigFileText(outputDirectory: string): string {
  return `export default { outputDirectory: '${outputDirectory}' }\n`
}

describe('loadAgentPipelineBuilderConfig', () => {
  let workingDirectory: string

  beforeEach(async () => {
    workingDirectory = await mkdtemp(path.join(tmpdir(), 'agent-pipeline-builder-'))
  })

  afterEach(async () => {
    await rm(workingDirectory, { recursive: true, force: true })
  })

  it('loads the default export of the config file of the working directory', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      writeConfigFileText('from-config-file')
    )

    const { config } = await loadAgentPipelineBuilderConfig({ workingDirectory })

    expect(config).toStrictEqual({ outputDirectory: 'from-config-file' })
  })

  it.each([
    { configFileName: 'agent-pipeline-builder.config.mts' },
    { configFileName: 'agent-pipeline-builder.config.js' },
    { configFileName: 'agent-pipeline-builder.config.mjs' }
  ])('loads the config file named $configFileName', async ({ configFileName }) => {
    await writeFile(path.join(workingDirectory, configFileName), writeConfigFileText('found'))

    const { config } = await loadAgentPipelineBuilderConfig({ workingDirectory })

    expect(config).toStrictEqual({ outputDirectory: 'found' })
  })

  it('loads the TypeScript config file when a JavaScript one is next to it', async () => {
    await writeFile(
      path.join(workingDirectory, 'agent-pipeline-builder.config.js'),
      writeConfigFileText('from-javascript')
    )
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      writeConfigFileText('from-typescript')
    )

    const { config } = await loadAgentPipelineBuilderConfig({ workingDirectory })

    expect(config).toStrictEqual({ outputDirectory: 'from-typescript' })
  })

  it('loads a config file with type annotations', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      [
        'type TTestConfig = { outputDirectory: string }',
        "const config: TTestConfig = { outputDirectory: 'typed' }",
        'export default config',
        ''
      ].join('\n')
    )

    const { config } = await loadAgentPipelineBuilderConfig({ workingDirectory })

    expect(config).toStrictEqual({ outputDirectory: 'typed' })
  })

  it('loads the config file at a path relative to the working directory', async () => {
    await mkdir(path.join(workingDirectory, 'configs'))
    await writeFile(
      path.join(workingDirectory, 'configs', 'custom.config.ts'),
      writeConfigFileText('from-custom-file')
    )

    const { config } = await loadAgentPipelineBuilderConfig({
      workingDirectory,
      configFilePath: 'configs/custom.config.ts'
    })

    expect(config).toStrictEqual({ outputDirectory: 'from-custom-file' })
  })

  it('loads the config file at an absolute path', async () => {
    const configFilePath = path.join(workingDirectory, 'custom.config.ts')

    await writeFile(configFilePath, writeConfigFileText('from-absolute-path'))

    const { config } = await loadAgentPipelineBuilderConfig({
      workingDirectory: path.join(workingDirectory, 'another-directory'),
      configFilePath
    })

    expect(config).toStrictEqual({ outputDirectory: 'from-absolute-path' })
  })

  it('loads the config file at the given path instead of the one of the working directory', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      writeConfigFileText('from-default-file')
    )
    await writeFile(
      path.join(workingDirectory, 'custom.config.ts'),
      writeConfigFileText('from-custom-file')
    )

    const { config } = await loadAgentPipelineBuilderConfig({
      workingDirectory,
      configFilePath: 'custom.config.ts'
    })

    expect(config).toStrictEqual({ outputDirectory: 'from-custom-file' })
  })

  it('returns the path of the loaded config file', async () => {
    await writeFile(
      path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME),
      writeConfigFileText('from-config-file')
    )

    const { configFilePath } = await loadAgentPipelineBuilderConfig({ workingDirectory })

    expect(configFilePath).toBe(path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME))
  })

  it('rejects a working directory without a config file', async () => {
    const loadPromise = loadAgentPipelineBuilderConfig({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'config-file-not-found',
      details: { workingDirectory }
    })
  })

  it('rejects a given path without a file', async () => {
    const loadPromise = loadAgentPipelineBuilderConfig({
      workingDirectory,
      configFilePath: 'missing.config.ts'
    })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'config-file-not-found',
      details: { configFilePath: path.join(workingDirectory, 'missing.config.ts') }
    })
  })

  it('rejects a given path of a directory', async () => {
    await mkdir(path.join(workingDirectory, 'configs'))

    const loadPromise = loadAgentPipelineBuilderConfig({
      workingDirectory,
      configFilePath: 'configs'
    })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'config-file-not-found',
      details: { configFilePath: path.join(workingDirectory, 'configs') }
    })
  })

  it('rejects a config file that does not run and keeps the cause', async () => {
    const configFilePath = path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME)

    await writeFile(configFilePath, "throw new Error('broken config file')\n")

    const loadPromise = loadAgentPipelineBuilderConfig({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'config-file-not-loaded',
      details: { configFilePath },
      cause: expect.any(Error)
    })
  })

  it('rejects a config file without a default export', async () => {
    const configFilePath = path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME)

    await writeFile(configFilePath, "export const config = { outputDirectory: 'named' }\n")

    const loadPromise = loadAgentPipelineBuilderConfig({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'config-file-without-config',
      details: { configFilePath }
    })
  })

  it.each([
    { defaultExportText: "'text'" },
    { defaultExportText: '42' },
    { defaultExportText: 'null' },
    { defaultExportText: '[]' },
    { defaultExportText: '() => ({})' }
  ])(
    'rejects a config file with the default export $defaultExportText that is not an object',
    async ({ defaultExportText }) => {
      const configFilePath = path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME)

      await writeFile(configFilePath, `export default ${defaultExportText}\n`)

      const loadPromise = loadAgentPipelineBuilderConfig({ workingDirectory })

      await expect(loadPromise).rejects.toMatchObject({
        code: 'config-file-without-config',
        details: { configFilePath }
      })
    }
  )

  it('rejects a config file with an invalid config and names the file and the wrong value', async () => {
    const configFilePath = path.join(workingDirectory, DEFAULT_CONFIG_FILE_NAME)

    await writeFile(configFilePath, 'export default { outputDirectory: 42 }\n')

    const loadPromise = loadAgentPipelineBuilderConfig({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'invalid-config',
      details: { configFilePath },
      problems: [{ path: ['outputDirectory'], code: 'invalid_type' }]
    })
  })
})

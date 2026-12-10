import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../agent/presets/build-agent-preset.js'

import { exportAgentPresets } from './export-agent-presets.js'

describe('exportAgentPresets', () => {
  let workingDirectory: string

  beforeEach(async () => {
    workingDirectory = await mkdtemp(path.join(tmpdir(), 'agent-pipeline-builder-'))
  })

  afterEach(async () => {
    await rm(workingDirectory, { recursive: true, force: true })
  })

  it('writes a file named after every agent preset into the default output directory', async () => {
    await exportAgentPresets(
      {
        agentPresets: {
          'frontend-developer': { role: 'developer', specialization: 'frontend' },
          reviewer: { role: 'reviewer' }
        }
      },
      { workingDirectory }
    )

    const fileNames = await readdir(path.join(workingDirectory, 'static', 'agents'))

    expect(new Set(fileNames)).toStrictEqual(new Set(['frontend-developer.json', 'reviewer.json']))
  })

  it('writes the built agent preset into its file as indented JSON', async () => {
    await exportAgentPresets(
      { agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    const fileText = await readFile(
      path.join(workingDirectory, 'static', 'agents', 'reviewer.json'),
      'utf8'
    )

    expect(fileText).toBe(`${JSON.stringify(buildAgentPreset({ role: 'reviewer' }), null, 2)}\n`)
  })

  it('writes the files into the output directory of the config and creates it', async () => {
    await exportAgentPresets(
      { outputDirectory: 'build/agent-presets', agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    const fileNames = await readdir(path.join(workingDirectory, 'build', 'agent-presets'))

    expect(fileNames).toStrictEqual(['reviewer.json'])
  })

  it('uses the output directory of the export options instead of the one of the config', async () => {
    await exportAgentPresets(
      { outputDirectory: 'from-config', agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory, outputDirectory: 'from-export-options' }
    )

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual(['from-export-options'])
  })

  it('keeps an absolute output directory as it is', async () => {
    const outputDirectory = path.join(workingDirectory, 'absolute-output')

    await exportAgentPresets(
      { outputDirectory, agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory: path.join(workingDirectory, 'another-directory') }
    )

    const fileNames = await readdir(outputDirectory)

    expect(fileNames).toStrictEqual(['reviewer.json'])
  })

  it('overwrites the file of an agent preset that exists', async () => {
    const outputDirectory = path.join(workingDirectory, 'static', 'agents')
    const filePath = path.join(outputDirectory, 'reviewer.json')

    await mkdir(outputDirectory, { recursive: true })
    await writeFile(filePath, 'old content')

    await exportAgentPresets(
      { agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    const fileText = await readFile(filePath, 'utf8')

    expect(JSON.parse(fileText)).toStrictEqual(buildAgentPreset({ role: 'reviewer' }))
  })

  it('keeps the other files of the output directory', async () => {
    const outputDirectory = path.join(workingDirectory, 'static', 'agents')
    const otherFilePath = path.join(outputDirectory, 'notes.txt')

    await mkdir(outputDirectory, { recursive: true })
    await writeFile(otherFilePath, 'other content')

    await exportAgentPresets(
      { agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    const otherFileText = await readFile(otherFilePath, 'utf8')

    expect(otherFileText).toBe('other content')
  })

  it('returns the output directory and the paths of the written files', async () => {
    const exportResult = await exportAgentPresets(
      { agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    expect(exportResult).toStrictEqual({
      outputDirectory: path.join(workingDirectory, 'static', 'agents'),
      filePaths: [path.join(workingDirectory, 'static', 'agents', 'reviewer.json')]
    })
  })

  it.each([
    { agentPresetName: '../secrets' },
    { agentPresetName: 'nested/reviewer' },
    { agentPresetName: 'Reviewer' },
    { agentPresetName: 'strict reviewer' },
    { agentPresetName: 'strict.reviewer' },
    { agentPresetName: 'reviewer-' },
    { agentPresetName: '' }
  ])(
    'rejects the name "$agentPresetName" of an agent preset that is not in kebab case',
    async ({ agentPresetName }) => {
      const exportPromise = exportAgentPresets(
        { agentPresets: { [agentPresetName]: { role: 'reviewer' } } },
        { workingDirectory }
      )

      await expect(exportPromise).rejects.toMatchObject({
        name: 'AgentPipelineBuilderError',
        code: 'invalid-agent-preset-name',
        details: { agentPresetName }
      })
    }
  )

  it('writes no files when the name of one agent preset is rejected', async () => {
    const exportPromise = exportAgentPresets(
      { agentPresets: { reviewer: { role: 'reviewer' }, '../secrets': { role: 'reviewer' } } },
      { workingDirectory }
    )

    await expect(exportPromise).rejects.toMatchObject({ code: 'invalid-agent-preset-name' })

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual([])
  })
})

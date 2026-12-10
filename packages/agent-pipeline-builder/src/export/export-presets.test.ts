import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../agent/presets/build-agent-preset.js'
import { buildDocumentKindPreset } from '../document/presets/build-document-kind-preset.js'

import { exportPresets } from './export-presets.js'

const DOCUMENT_KIND_PRESET_FILE_NAMES = [
  'task.json',
  'plan.json',
  'analysis.json',
  'design.json',
  'diagnosis.json',
  'report.json',
  'handover.json',
  'findings.json'
]

describe('exportPresets', () => {
  let workingDirectory: string

  beforeEach(async () => {
    workingDirectory = await mkdtemp(path.join(tmpdir(), 'agent-pipeline-builder-'))
  })

  afterEach(async () => {
    await rm(workingDirectory, { recursive: true, force: true })
  })

  it('writes a file named after every agent preset into the agents directory of the default output directory', async () => {
    await exportPresets(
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
    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const fileText = await readFile(
      path.join(workingDirectory, 'static', 'agents', 'reviewer.json'),
      'utf8'
    )

    expect(fileText).toBe(`${JSON.stringify(buildAgentPreset({ role: 'reviewer' }), null, 2)}\n`)
  })

  it('writes a file named after every written document kind into the documents directory of the default output directory', async () => {
    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const fileNames = await readdir(path.join(workingDirectory, 'static', 'documents'))

    expect(new Set(fileNames)).toStrictEqual(new Set(DOCUMENT_KIND_PRESET_FILE_NAMES))
  })

  it('writes the built document kind preset into its file as indented JSON', async () => {
    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const fileText = await readFile(
      path.join(workingDirectory, 'static', 'documents', 'report.json'),
      'utf8'
    )

    expect(fileText).toBe(`${JSON.stringify(buildDocumentKindPreset('report'), null, 2)}\n`)
  })

  it('writes the document kind preset with the form that the config gives for the kind', async () => {
    await exportPresets(
      {
        agentPresets: { reviewer: { role: 'reviewer' } },
        documentKindForms: { report: { purpose: 'A custom purpose.' } }
      },
      { workingDirectory }
    )

    const fileText = await readFile(
      path.join(workingDirectory, 'static', 'documents', 'report.json'),
      'utf8'
    )

    expect(JSON.parse(fileText)).toStrictEqual(
      buildDocumentKindPreset('report', { purpose: 'A custom purpose.' })
    )
  })

  it('writes no files when a document kind form of the config is rejected', async () => {
    const exportPromise = exportPresets(
      {
        agentPresets: { reviewer: { role: 'reviewer' } },
        documentKindForms: {
          report: { sections: [{ heading: '', isRequired: true, instructions: 'Anything.' }] }
        }
      },
      { workingDirectory }
    )

    await expect(exportPromise).rejects.toMatchObject({ code: 'invalid-document-kind-form' })

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual([])
  })

  it('puts the agents and the documents directories into the output directory of the config and creates it', async () => {
    await exportPresets(
      { outputDirectory: 'build/presets', agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    const directoryNames = await readdir(path.join(workingDirectory, 'build', 'presets'))

    expect(new Set(directoryNames)).toStrictEqual(new Set(['agents', 'documents']))
  })

  it('uses the output directory of the export options instead of the one of the config', async () => {
    await exportPresets(
      { outputDirectory: 'from-config', agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory, outputDirectory: 'from-export-options' }
    )

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual(['from-export-options'])
  })

  it('keeps an absolute output directory as it is', async () => {
    const outputDirectory = path.join(workingDirectory, 'absolute-output')

    await exportPresets(
      { outputDirectory, agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory: path.join(workingDirectory, 'another-directory') }
    )

    const fileNames = await readdir(path.join(outputDirectory, 'agents'))

    expect(fileNames).toStrictEqual(['reviewer.json'])
  })

  it('overwrites the file of an agent preset that exists', async () => {
    const agentPresetDirectory = path.join(workingDirectory, 'static', 'agents')
    const filePath = path.join(agentPresetDirectory, 'reviewer.json')

    await mkdir(agentPresetDirectory, { recursive: true })
    await writeFile(filePath, 'old content')

    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const fileText = await readFile(filePath, 'utf8')

    expect(JSON.parse(fileText)).toStrictEqual(buildAgentPreset({ role: 'reviewer' }))
  })

  it('overwrites the file of a document kind preset that exists', async () => {
    const documentKindPresetDirectory = path.join(workingDirectory, 'static', 'documents')
    const filePath = path.join(documentKindPresetDirectory, 'report.json')

    await mkdir(documentKindPresetDirectory, { recursive: true })
    await writeFile(filePath, 'old content')

    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const fileText = await readFile(filePath, 'utf8')

    expect(JSON.parse(fileText)).toStrictEqual(buildDocumentKindPreset('report'))
  })

  it('keeps the other files of the output directory', async () => {
    const agentPresetDirectory = path.join(workingDirectory, 'static', 'agents')
    const otherFilePath = path.join(agentPresetDirectory, 'notes.txt')

    await mkdir(agentPresetDirectory, { recursive: true })
    await writeFile(otherFilePath, 'other content')

    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const otherFileText = await readFile(otherFilePath, 'utf8')

    expect(otherFileText).toBe('other content')
  })

  it('returns the output directory and the paths of the written files', async () => {
    const exportResult = await exportPresets(
      { agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    expect(exportResult).toStrictEqual({
      outputDirectory: path.join(workingDirectory, 'static'),
      agentPresetFilePaths: [path.join(workingDirectory, 'static', 'agents', 'reviewer.json')],
      documentKindPresetFilePaths: DOCUMENT_KIND_PRESET_FILE_NAMES.map((fileName) =>
        path.join(workingDirectory, 'static', 'documents', fileName)
      )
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
      const exportPromise = exportPresets(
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
    const exportPromise = exportPresets(
      { agentPresets: { reviewer: { role: 'reviewer' }, '../secrets': { role: 'reviewer' } } },
      { workingDirectory }
    )

    await expect(exportPromise).rejects.toMatchObject({ code: 'invalid-agent-preset-name' })

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual([])
  })
})

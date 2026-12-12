import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../agent/presets/build-agent-preset.js'
import type { TAgentPipelineBuilderConfig } from '../config/agent-pipeline-builder-config.types.js'
import { buildPipelinePresetsFromConfig } from '../config/build-pipeline-presets-from-config.js'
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

const DEVELOP_CYCLE_DEFINITION = {
  name: 'develop',
  round: {
    steps: {
      work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const

const PIPELINE_CONFIG = {
  pipelinePresets: {
    'develop-and-review': { cycles: [DEVELOP_CYCLE_DEFINITION] },
    'design-then-develop': {
      cycles: [
        {
          name: 'design',
          round: {
            steps: {
              work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
              review: { agentPresetName: 'reviewer' }
            }
          }
        },
        { ...DEVELOP_CYCLE_DEFINITION, givenDocuments: [{ cycleName: 'design', stepKind: 'work' }] }
      ]
    }
  }
} as const satisfies TAgentPipelineBuilderConfig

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

    await expect(exportPromise).rejects.toMatchObject({
      code: 'invalid-config',
      problems: [{ path: ['documentKindForms', 'report', 'sections', 0, 'heading'] }]
    })

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual([])
  })

  it('puts the agents, the documents and the pipelines directories and the preset index into the output directory of the config and creates it', async () => {
    await exportPresets(
      { outputDirectory: 'build/presets', agentPresets: { reviewer: { role: 'reviewer' } } },
      { workingDirectory }
    )

    const entryNames = await readdir(path.join(workingDirectory, 'build', 'presets'))

    expect(new Set(entryNames)).toStrictEqual(
      new Set(['agents', 'documents', 'pipelines', 'presets.json'])
    )
  })

  it('lists the names of the agent presets in the order of the config and the written document kinds in the preset index', async () => {
    await exportPresets(
      {
        agentPresets: {
          reviewer: { role: 'reviewer' },
          'frontend-developer': { role: 'developer', specialization: 'frontend' }
        }
      },
      { workingDirectory }
    )

    const fileText = await readFile(path.join(workingDirectory, 'static', 'presets.json'), 'utf8')

    expect(JSON.parse(fileText)).toStrictEqual({
      agentPresetNames: ['reviewer', 'frontend-developer'],
      pipelinePresetNames: [],
      documentKinds: [
        'task',
        'plan',
        'analysis',
        'design',
        'diagnosis',
        'report',
        'handover',
        'findings'
      ]
    })
  })

  it('lists the roles in the preset index when the config lists no agent presets', async () => {
    await exportPresets({}, { workingDirectory })

    const fileText = await readFile(path.join(workingDirectory, 'static', 'presets.json'), 'utf8')

    expect(JSON.parse(fileText)).toMatchObject({
      agentPresetNames: ['developer', 'reviewer', 'architect', 'manager']
    })
  })

  it('writes the preset index as indented JSON that ends with a line break', async () => {
    await exportPresets({ agentPresets: {} }, { workingDirectory })

    const fileText = await readFile(path.join(workingDirectory, 'static', 'presets.json'), 'utf8')

    expect(fileText).toBe(`${JSON.stringify(JSON.parse(fileText), null, 2)}\n`)
  })

  it('keeps the file of an agent preset that the config no longer lists and leaves it out of the preset index', async () => {
    await exportPresets(
      { agentPresets: { reviewer: { role: 'reviewer' }, developer: { role: 'developer' } } },
      { workingDirectory }
    )

    await exportPresets({ agentPresets: { reviewer: { role: 'reviewer' } } }, { workingDirectory })

    const fileNames = await readdir(path.join(workingDirectory, 'static', 'agents'))
    const fileText = await readFile(path.join(workingDirectory, 'static', 'presets.json'), 'utf8')

    expect(new Set(fileNames)).toStrictEqual(new Set(['developer.json', 'reviewer.json']))
    expect(JSON.parse(fileText)).toMatchObject({ agentPresetNames: ['reviewer'] })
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
      ),
      pipelinePresetFilePaths: [],
      presetIndexFilePath: path.join(workingDirectory, 'static', 'presets.json')
    })
  })

  it('writes no files when the name of one agent preset cannot be the name of its file', async () => {
    const exportPromise = exportPresets(
      { agentPresets: { reviewer: { role: 'reviewer' }, '../secrets': { role: 'reviewer' } } },
      { workingDirectory }
    )

    await expect(exportPromise).rejects.toMatchObject({
      code: 'invalid-config',
      problems: [{ path: ['agentPresets', '../secrets'] }]
    })

    const directoryNames = await readdir(workingDirectory)

    expect(directoryNames).toStrictEqual([])
  })

  it('writes a file named after every pipeline preset of the config into the pipelines directory', async () => {
    await exportPresets(PIPELINE_CONFIG, { workingDirectory })

    const fileNames = await readdir(path.join(workingDirectory, 'static', 'pipelines'))

    expect(new Set(fileNames)).toStrictEqual(
      new Set(['develop-and-review.json', 'design-then-develop.json'])
    )
  })

  it('writes the built pipeline preset into its file as indented JSON', async () => {
    await exportPresets(PIPELINE_CONFIG, { workingDirectory })

    const fileText = await readFile(
      path.join(workingDirectory, 'static', 'pipelines', 'design-then-develop.json'),
      'utf8'
    )

    expect(fileText).toBe(
      `${JSON.stringify(buildPipelinePresetsFromConfig(PIPELINE_CONFIG)['design-then-develop'], null, 2)}\n`
    )
  })

  it('lists the names of the pipeline presets in the order of the config in the preset index', async () => {
    await exportPresets(PIPELINE_CONFIG, { workingDirectory })

    const fileText = await readFile(path.join(workingDirectory, 'static', 'presets.json'), 'utf8')

    expect(JSON.parse(fileText)).toMatchObject({
      pipelinePresetNames: ['develop-and-review', 'design-then-develop']
    })
  })

  it('returns the paths of the written pipeline preset files', async () => {
    const { pipelinePresetFilePaths } = await exportPresets(PIPELINE_CONFIG, { workingDirectory })

    expect(pipelinePresetFilePaths).toStrictEqual([
      path.join(workingDirectory, 'static', 'pipelines', 'develop-and-review.json'),
      path.join(workingDirectory, 'static', 'pipelines', 'design-then-develop.json')
    ])
  })

  it('writes no files when a pipeline preset of the config cannot be built', async () => {
    const exportPromise = exportPresets(
      {
        pipelinePresets: {
          'develop-and-review': {
            cycles: [
              {
                ...DEVELOP_CYCLE_DEFINITION,
                round: {
                  steps: {
                    ...DEVELOP_CYCLE_DEFINITION.round.steps,
                    work: { agentPresetName: 'tester', resultDocumentKind: 'report' }
                  }
                }
              }
            ]
          }
        }
      },
      { workingDirectory }
    )

    await expect(exportPromise).rejects.toMatchObject({ code: 'pipeline-agent-preset-not-found' })
    expect(await readdir(workingDirectory)).toStrictEqual([])
  })
})

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TAgentPipelineBuilderConfig } from '../config/agent-pipeline-builder-config.types.js'
import { buildAgentPresetsFromConfig } from '../config/build-agent-presets-from-config.js'
import { buildPipelinePresetsFromConfig } from '../config/build-pipeline-presets-from-config.js'
import { buildDocumentKindPreset } from '../document/presets/build-document-kind-preset.js'
import { buildDocumentKindPresets } from '../document/presets/build-document-kind-presets.js'

import { exportPresets } from './export-presets.js'
import { loadPresets } from './load-presets.js'

const REVIEWER_CONFIG = { agentPresets: { reviewer: { role: 'reviewer' } } } as const

const TWO_AGENT_CONFIG = {
  agentPresets: { reviewer: { role: 'reviewer' }, developer: { role: 'developer' } }
} as const

const LONG_FILE_REPEAT_COUNT = 500_000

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

describe('loadPresets', () => {
  let workingDirectory: string

  function resolveOutputFilePath(...pathParts: readonly string[]): string {
    return path.join(workingDirectory, 'static', ...pathParts)
  }

  async function changePresetIndex(changedFields: Record<string, unknown>): Promise<void> {
    const presetIndexFilePath = resolveOutputFilePath('presets.json')
    const presetIndex: unknown = JSON.parse(await readFile(presetIndexFilePath, 'utf8'))

    await writeFile(
      presetIndexFilePath,
      JSON.stringify({ ...Object(presetIndex), ...changedFields })
    )
  }

  beforeEach(async () => {
    workingDirectory = await mkdtemp(path.join(tmpdir(), 'agent-pipeline-builder-'))
  })

  afterEach(async () => {
    await rm(workingDirectory, { recursive: true, force: true })
  })

  it('returns the agent presets of every role as they were built and exported', async () => {
    await exportPresets({}, { workingDirectory })

    const { agentPresetByName } = await loadPresets({ workingDirectory })

    expect(agentPresetByName).toStrictEqual(buildAgentPresetsFromConfig({}))
  })

  it('returns the document kind presets as they were built and exported', async () => {
    await exportPresets({}, { workingDirectory })

    const { documentKindPresetByKind } = await loadPresets({ workingDirectory })

    expect(documentKindPresetByKind).toStrictEqual(buildDocumentKindPresets())
  })

  it('returns the presets of a config that changes the agents and the forms as they were built', async () => {
    const config = {
      buildOptions: { modelNameByTier: { strong: 'strong-model' } },
      rolePresets: { reviewer: { capabilities: ['read-files'] } },
      agentPresets: {
        reviewer: { role: 'reviewer' },
        'frontend-developer': { role: 'developer', specialization: 'frontend' }
      },
      documentKindForms: {
        report: {
          purpose: 'A custom purpose.',
          sections: [{ heading: 'Summary', isRequired: true, instructions: 'Sum the work up.' }]
        }
      }
    } as const

    await exportPresets(config, { workingDirectory })

    const { agentPresetByName, documentKindPresetByKind } = await loadPresets({ workingDirectory })

    expect({ agentPresetByName, documentKindPresetByKind }).toStrictEqual({
      agentPresetByName: buildAgentPresetsFromConfig(config),
      documentKindPresetByKind: buildDocumentKindPresets(config.documentKindForms)
    })
  })

  it('returns the default output directory of the working directory', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })

    const { outputDirectory } = await loadPresets({ workingDirectory })

    expect(outputDirectory).toBe(path.join(workingDirectory, 'static'))
  })

  it('loads from the given output directory relative to the working directory', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory, outputDirectory: 'build/presets' })

    const { outputDirectory, agentPresetByName } = await loadPresets({
      workingDirectory,
      outputDirectory: 'build/presets'
    })

    expect(outputDirectory).toBe(path.join(workingDirectory, 'build', 'presets'))
    expect(Object.keys(agentPresetByName)).toStrictEqual(['reviewer'])
  })

  it('loads from an absolute output directory as it is', async () => {
    const outputDirectory = path.join(workingDirectory, 'absolute-output')

    await exportPresets(REVIEWER_CONFIG, { outputDirectory })

    const loadResult = await loadPresets({
      workingDirectory: path.join(workingDirectory, 'another-directory'),
      outputDirectory
    })

    expect(Object.keys(loadResult.agentPresetByName)).toStrictEqual(['reviewer'])
  })

  it('leaves out the agent preset that a later export no longer lists', async () => {
    await exportPresets(TWO_AGENT_CONFIG, { workingDirectory })
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })

    const { agentPresetByName } = await loadPresets({ workingDirectory })

    expect(Object.keys(agentPresetByName)).toStrictEqual(['reviewer'])
  })

  it('loads the presets when a file that the preset index does not name is not a preset', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await writeFile(resolveOutputFilePath('agents', 'old-agent.json'), 'old content')

    const { agentPresetByName } = await loadPresets({ workingDirectory })

    expect(Object.keys(agentPresetByName)).toStrictEqual(['reviewer'])
  })

  it('rejects an output directory without a preset index', async () => {
    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'preset-index-not-found',
      details: { outputDirectory: path.join(workingDirectory, 'static') }
    })
  })

  it('rejects a preset index that is not JSON and keeps the cause', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await writeFile(resolveOutputFilePath('presets.json'), '{ not json')

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'preset-file-not-read',
      details: { filePath: resolveOutputFilePath('presets.json') },
      cause: expect.any(Error)
    })
  })

  it.each([
    {
      title: 'a field that the builder does not write',
      changedFields: { version: 1 },
      path: ['version'],
      code: 'unrecognized_keys'
    },
    {
      title: 'agent preset names that are not a list',
      changedFields: { agentPresetNames: 'reviewer' },
      path: ['agentPresetNames'],
      code: 'invalid_type'
    },
    {
      title: 'a name of an agent preset that leads out of the directory',
      changedFields: { agentPresetNames: ['../secrets'] },
      path: ['agentPresetNames', 0],
      code: 'invalid_format'
    },
    {
      title: 'an unknown document kind',
      changedFields: {
        documentKinds: [
          'task',
          'plan',
          'analysis',
          'design',
          'diagnosis',
          'report',
          'handover',
          'findings',
          'memo'
        ]
      },
      path: ['documentKinds', 8],
      code: 'invalid_value'
    },
    {
      title: 'a written document kind that is not named',
      changedFields: {
        documentKinds: ['task', 'plan', 'analysis', 'design', 'diagnosis', 'report', 'handover']
      },
      path: ['documentKinds'],
      code: 'custom'
    }
  ])('rejects a preset index with $title', async ({ changedFields, path: problemPath, code }) => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await changePresetIndex(changedFields)

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'invalid-preset-index',
      details: { filePath: resolveOutputFilePath('presets.json') },
      problems: [{ path: problemPath, code }]
    })
  })

  it('rejects a preset index that names an agent preset without its file', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await rm(resolveOutputFilePath('agents', 'reviewer.json'))

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'preset-file-not-read',
      details: { filePath: resolveOutputFilePath('agents', 'reviewer.json') }
    })
  })

  it('rejects a file of a document kind preset that is not there', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await rm(resolveOutputFilePath('documents', 'report.json'))

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'preset-file-not-read',
      details: { filePath: resolveOutputFilePath('documents', 'report.json') }
    })
  })

  it('rejects a file of an agent preset that is not JSON and keeps the cause', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await writeFile(resolveOutputFilePath('agents', 'reviewer.json'), 'old content')

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'preset-file-not-read',
      details: { filePath: resolveOutputFilePath('agents', 'reviewer.json') },
      cause: expect.any(Error)
    })
  })

  it('rejects a file of an agent preset that is not a preset and names the file and the wrong field', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await writeFile(resolveOutputFilePath('agents', 'reviewer.json'), JSON.stringify({ role: 5 }))

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'invalid-agent-preset',
      details: { filePath: resolveOutputFilePath('agents', 'reviewer.json') },
      problems: expect.arrayContaining([expect.objectContaining({ path: ['role'] })])
    })
  })

  it('rejects a file of a document kind preset that is not a preset and names the file and the wrong field', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await writeFile(
      resolveOutputFilePath('documents', 'report.json'),
      JSON.stringify({ ...buildDocumentKindPreset('report'), format: 'html' })
    )

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'invalid-document-kind-preset',
      details: { filePath: resolveOutputFilePath('documents', 'report.json') },
      problems: [{ path: ['format'], code: 'invalid_value' }]
    })
  })

  it('rejects a file of a document kind preset whose kind is not the name of the file', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })
    await writeFile(
      resolveOutputFilePath('documents', 'report.json'),
      JSON.stringify(buildDocumentKindPreset('plan'))
    )

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'invalid-document-kind-preset',
      details: { filePath: resolveOutputFilePath('documents', 'report.json') },
      problems: [{ path: ['kind'], code: 'custom' }]
    })
  })

  it('reports the first wrong file in the order of the preset index', async () => {
    await exportPresets(TWO_AGENT_CONFIG, { workingDirectory })
    await writeFile(
      resolveOutputFilePath('agents', 'reviewer.json'),
      'old content'.repeat(LONG_FILE_REPEAT_COUNT)
    )
    await rm(resolveOutputFilePath('agents', 'developer.json'))

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      details: { filePath: resolveOutputFilePath('agents', 'reviewer.json') }
    })
  })

  it('returns the pipeline presets as they were built and exported', async () => {
    await exportPresets(PIPELINE_CONFIG, { workingDirectory })

    const { pipelinePresetByName } = await loadPresets({ workingDirectory })

    expect(pipelinePresetByName).toStrictEqual(buildPipelinePresetsFromConfig(PIPELINE_CONFIG))
  })

  it('returns no pipeline presets for a config without them', async () => {
    await exportPresets(REVIEWER_CONFIG, { workingDirectory })

    const { pipelinePresetByName } = await loadPresets({ workingDirectory })

    expect(pipelinePresetByName).toStrictEqual({})
  })

  it('rejects a file of a pipeline preset that is not a preset and names the file and the wrong field', async () => {
    await exportPresets(PIPELINE_CONFIG, { workingDirectory })
    await writeFile(
      resolveOutputFilePath('pipelines', 'develop-and-review.json'),
      JSON.stringify({ cycles: 5 })
    )

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'invalid-pipeline-preset',
      details: { filePath: resolveOutputFilePath('pipelines', 'develop-and-review.json') },
      problems: expect.arrayContaining([expect.objectContaining({ path: ['cycles'] })])
    })
  })

  it('rejects a preset index that names a pipeline preset without its file', async () => {
    await exportPresets(PIPELINE_CONFIG, { workingDirectory })
    await changePresetIndex({ pipelinePresetNames: ['develop-and-review', 'release'] })

    const loadPromise = loadPresets({ workingDirectory })

    await expect(loadPromise).rejects.toMatchObject({
      code: 'preset-file-not-read',
      details: { filePath: resolveOutputFilePath('pipelines', 'release.json') }
    })
  })
})

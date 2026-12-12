import { describe, expect, it } from 'vitest'

import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { WRITTEN_DOCUMENT_KINDS } from '../kinds/written-document-kinds.js'

import { buildDocumentKindPreset } from './build-document-kind-preset.js'
import { parseDocumentKindPreset } from './parse-document-kind-preset.js'

const REPORT_PRESET = buildDocumentKindPreset('report')

function readStoredValue(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value))
}

function omitKey(record: Readonly<Record<string, unknown>>, omittedKey: string): unknown {
  return Object.fromEntries(Object.entries(record).filter(([key]) => key !== omittedKey))
}

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }

  return null
}

function findPresetProblems(value: unknown): unknown {
  const error = catchError(() => parseDocumentKindPreset(value))

  if (error instanceof AgentPipelineBuilderError) {
    return error.problems.map(({ path, code }) => ({ path, code }))
  }

  return error
}

describe('parseDocumentKindPreset', () => {
  it.each(WRITTEN_DOCUMENT_KINDS.map((documentKind) => ({ documentKind })))(
    'returns the stored preset of the $documentKind as it was built',
    ({ documentKind }) => {
      const documentKindPreset = buildDocumentKindPreset(documentKind)

      expect(parseDocumentKindPreset(readStoredValue(documentKindPreset))).toStrictEqual(
        documentKindPreset
      )
    }
  )

  it('returns a stored preset of a form without sections as it was built', () => {
    const documentKindPreset = buildDocumentKindPreset('report', {
      purpose: 'A custom purpose.',
      sections: []
    })

    expect(parseDocumentKindPreset(readStoredValue(documentKindPreset))).toStrictEqual(
      documentKindPreset
    )
  })

  it('rejects a value that is not a preset with the code of the error and no details', () => {
    expect(catchError(() => parseDocumentKindPreset({}))).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'invalid-document-kind-preset',
      details: {}
    })
  })

  it('keeps the given details in the error', () => {
    const error = catchError(() =>
      parseDocumentKindPreset({}, { filePath: 'documents/report.json' })
    )

    expect(error).toMatchObject({
      code: 'invalid-document-kind-preset',
      details: { filePath: 'documents/report.json' }
    })
  })

  it.each([
    { title: 'a number', value: 5 },
    { title: 'null', value: null },
    { title: 'a list', value: [] }
  ])('rejects $title', ({ value }) => {
    expect(findPresetProblems(value)).toStrictEqual([{ path: [], code: 'invalid_type' }])
  })

  it('rejects a preset without its template', () => {
    const storedPreset = omitKey(REPORT_PRESET, 'template')

    expect(findPresetProblems(storedPreset)).toStrictEqual([
      { path: ['template'], code: 'invalid_type' }
    ])
  })

  it('rejects a preset with a field that the builder does not write', () => {
    const storedPreset = { ...REPORT_PRESET, fileName: 'report.md' }

    expect(findPresetProblems(storedPreset)).toStrictEqual([
      { path: ['fileName'], code: 'unrecognized_keys' }
    ])
  })

  it.each([
    {
      title: 'the reference as its kind',
      changedFields: { kind: 'reference' },
      path: ['kind'],
      code: 'invalid_value'
    },
    {
      title: 'a format that the builder does not write',
      changedFields: { format: 'html' },
      path: ['format'],
      code: 'invalid_value'
    },
    {
      title: 'a purpose that is not a text',
      changedFields: { purpose: null },
      path: ['purpose'],
      code: 'invalid_type'
    },
    {
      title: 'sections that are not a list',
      changedFields: { sections: {} },
      path: ['sections'],
      code: 'invalid_type'
    },
    {
      title: 'a section without its requirement',
      changedFields: { sections: [{ heading: 'Summary', instructions: 'Sum the work up.' }] },
      path: ['sections', 0, 'isRequired'],
      code: 'invalid_type'
    },
    {
      title: 'a heading of two lines',
      changedFields: {
        sections: [{ heading: 'Two\nlines', isRequired: true, instructions: 'Anything.' }]
      },
      path: ['sections', 0, 'heading'],
      code: 'invalid_format'
    }
  ])('rejects a preset with $title', ({ changedFields, path, code }) => {
    const storedPreset = { ...REPORT_PRESET, ...changedFields }

    expect(findPresetProblems(storedPreset)).toStrictEqual([{ path, code }])
  })

  it('rejects a preset with a repeated heading', () => {
    const storedPreset = {
      ...REPORT_PRESET,
      sections: [
        { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
        { heading: 'Summary', isRequired: false, instructions: 'The same heading again.' }
      ]
    }

    expect(findPresetProblems(storedPreset)).toStrictEqual([
      { path: ['sections', 1, 'heading'], code: 'custom' }
    ])
  })
})

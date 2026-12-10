import { describe, expect, it } from 'vitest'

import { buildDocumentKindPreset } from './build-document-kind-preset.js'

const DOCUMENT_KIND_CASES = [
  {
    documentKind: 'task',
    expectedRequiredHeadings: ['Goal', 'What to do', 'Done when'],
    expectedOptionalHeadings: []
  },
  {
    documentKind: 'plan',
    expectedRequiredHeadings: ['Tasks', 'Dependencies'],
    expectedOptionalHeadings: ['Not covered']
  },
  {
    documentKind: 'analysis',
    expectedRequiredHeadings: ['Question', 'How it works now', 'Evidence'],
    expectedOptionalHeadings: ['Not covered']
  },
  {
    documentKind: 'design',
    expectedRequiredHeadings: ['Goal', 'How it is to work', 'What changes', 'Decisions'],
    expectedOptionalHeadings: ['Not covered']
  },
  {
    documentKind: 'diagnosis',
    expectedRequiredHeadings: ['Failure', 'Cause', 'Evidence'],
    expectedOptionalHeadings: ['Not covered']
  },
  {
    documentKind: 'report',
    expectedRequiredHeadings: ['What was done', 'Decisions', 'What was checked'],
    expectedOptionalHeadings: ['Not covered']
  },
  {
    documentKind: 'handover',
    expectedRequiredHeadings: ['State of the work', 'Next steps', 'What to know'],
    expectedOptionalHeadings: []
  },
  {
    documentKind: 'findings',
    expectedRequiredHeadings: ['What was checked', 'Findings'],
    expectedOptionalHeadings: ['Not covered']
  }
] as const

const CUSTOM_SECTIONS = [
  { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
  { heading: 'Risks', isRequired: true, instructions: 'What can go wrong.' },
  { heading: 'Notes', isRequired: false, instructions: 'Anything else.' }
]

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }

  return null
}

describe('buildDocumentKindPreset', () => {
  it.each(DOCUMENT_KIND_CASES)(
    'names the preset of the $documentKind by its kind',
    ({ documentKind }) => {
      const documentKindPreset = buildDocumentKindPreset(documentKind)

      expect(documentKindPreset.kind).toBe(documentKind)
    }
  )

  it.each(DOCUMENT_KIND_CASES)(
    'gives the $documentKind the markdown format',
    ({ documentKind }) => {
      const documentKindPreset = buildDocumentKindPreset(documentKind)

      expect(documentKindPreset.format).toBe('markdown')
    }
  )

  it('gives the report its purpose', () => {
    const documentKindPreset = buildDocumentKindPreset('report')

    expect(documentKindPreset.purpose).toBe('What was done and why.')
  })

  it.each(DOCUMENT_KIND_CASES)(
    'gives the $documentKind its sections in their order, the required ones first',
    ({ documentKind, expectedRequiredHeadings, expectedOptionalHeadings }) => {
      const documentKindPreset = buildDocumentKindPreset(documentKind)

      expect(documentKindPreset.sections.map((section) => section.heading)).toStrictEqual([
        ...expectedRequiredHeadings,
        ...expectedOptionalHeadings
      ])
    }
  )

  it.each(DOCUMENT_KIND_CASES)(
    'marks the required sections of the $documentKind',
    ({ documentKind, expectedRequiredHeadings }) => {
      const documentKindPreset = buildDocumentKindPreset(documentKind)

      const requiredHeadings = documentKindPreset.sections
        .filter((section) => section.isRequired)
        .map((section) => section.heading)

      expect(requiredHeadings).toStrictEqual(expectedRequiredHeadings)
    }
  )

  it.each(DOCUMENT_KIND_CASES)(
    'says what to write in every section of the $documentKind',
    ({ documentKind }) => {
      const documentKindPreset = buildDocumentKindPreset(documentKind)

      const sectionHeadingsWithoutInstructions = documentKindPreset.sections
        .filter((section) => section.instructions.trim() === '')
        .map((section) => section.heading)

      expect(sectionHeadingsWithoutInstructions).toStrictEqual([])
    }
  )

  it('builds the template from the headings of the sections in their order', () => {
    const documentKindPreset = buildDocumentKindPreset('handover')

    expect(documentKindPreset.template).toBe(
      '## State of the work\n\n## Next steps\n\n## What to know\n'
    )
  })

  it('leaves the sections that are not required out of the template', () => {
    const documentKindPreset = buildDocumentKindPreset('report')

    expect(documentKindPreset.template).toBe(
      '## What was done\n\n## Decisions\n\n## What was checked\n'
    )
  })

  it('uses the purpose of the given form instead of the default one', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { purpose: 'A custom purpose.' })

    expect(documentKindPreset.purpose).toBe('A custom purpose.')
  })

  it('keeps the default sections when the given form has only a purpose', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { purpose: 'A custom purpose.' })

    expect(documentKindPreset.sections).toStrictEqual(buildDocumentKindPreset('report').sections)
  })

  it('uses the sections of the given form instead of the default ones', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { sections: CUSTOM_SECTIONS })

    expect(documentKindPreset.sections).toStrictEqual(CUSTOM_SECTIONS)
  })

  it('keeps the default purpose when the given form has only sections', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { sections: CUSTOM_SECTIONS })

    expect(documentKindPreset.purpose).toBe('What was done and why.')
  })

  it('builds the template from the sections of the given form', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { sections: CUSTOM_SECTIONS })

    expect(documentKindPreset.template).toBe('## Summary\n\n## Risks\n')
  })

  it('builds an empty template for a form without sections', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { sections: [] })

    expect(documentKindPreset.template).toBe('')
  })

  it('builds an empty template for a form without required sections', () => {
    const documentKindPreset = buildDocumentKindPreset('report', {
      sections: [{ heading: 'Notes', isRequired: false, instructions: 'Anything else.' }]
    })

    expect(documentKindPreset.template).toBe('')
  })

  it.each([
    { caseName: 'an empty heading', sectionHeading: '' },
    { caseName: 'a heading of spaces', sectionHeading: '   ' },
    { caseName: 'a heading of two lines', sectionHeading: 'Two\nlines' },
    { caseName: 'a heading with a carriage return', sectionHeading: 'Two\rlines' },
    { caseName: 'a heading with a space before it', sectionHeading: ' Summary' },
    { caseName: 'a heading with a space after it', sectionHeading: 'Summary ' },
    { caseName: 'a heading with a tab after it', sectionHeading: 'Summary\t' }
  ])(
    'rejects $caseName with the document kind and the place of the heading',
    ({ sectionHeading }) => {
      const buildError = catchError(() =>
        buildDocumentKindPreset('report', {
          sections: [{ heading: sectionHeading, isRequired: true, instructions: 'Anything.' }]
        })
      )

      expect(buildError).toMatchObject({
        name: 'AgentPipelineBuilderError',
        code: 'invalid-document-kind-form',
        details: { documentKind: 'report' },
        problems: [{ path: ['sections', 0, 'heading'], code: 'invalid_format' }]
      })
    }
  )

  it('rejects a heading that is repeated in the document kind with the place of the repeat', () => {
    const buildError = catchError(() =>
      buildDocumentKindPreset('report', {
        sections: [
          { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
          { heading: 'Summary', isRequired: false, instructions: 'The same heading again.' }
        ]
      })
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'invalid-document-kind-form',
      details: { documentKind: 'report' },
      problems: [{ path: ['sections', 1, 'heading'], code: 'custom' }]
    })
  })

  it('reports every wrong heading of the given form', () => {
    const buildError = catchError(() =>
      buildDocumentKindPreset('report', {
        sections: [
          { heading: '', isRequired: true, instructions: 'Anything.' },
          { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
          { heading: 'Two\nlines', isRequired: true, instructions: 'Anything.' },
          { heading: 'Summary', isRequired: false, instructions: 'The same heading again.' }
        ]
      })
    )

    expect(buildError).toMatchObject({
      problems: [
        { path: ['sections', 0, 'heading'], code: 'invalid_format' },
        { path: ['sections', 2, 'heading'], code: 'invalid_format' },
        { path: ['sections', 3, 'heading'], code: 'custom' }
      ]
    })
  })

  it('accepts headings that differ only in the case of their letters', () => {
    const documentKindPreset = buildDocumentKindPreset('report', {
      sections: [
        { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
        { heading: 'summary', isRequired: true, instructions: 'Another section.' }
      ]
    })

    expect(documentKindPreset.template).toBe('## Summary\n\n## summary\n')
  })
})

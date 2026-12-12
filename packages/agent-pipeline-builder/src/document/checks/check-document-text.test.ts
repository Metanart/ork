import { describe, expect, it } from 'vitest'

import { buildDocumentKindPreset } from '../presets/build-document-kind-preset.js'

import { checkDocumentText } from './check-document-text.js'

const DOCUMENT_KIND_PRESET = buildDocumentKindPreset('report', {
  sections: [
    { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
    { heading: 'Risks', isRequired: true, instructions: 'What can go wrong.' },
    { heading: 'Notes', isRequired: false, instructions: 'Anything else.' }
  ]
})

function joinLines(lines: readonly string[]): string {
  return lines.join('\n')
}

describe('checkDocumentText', () => {
  it('finds no problems in a document with text in every required section', () => {
    const documentText = joinLines(['## Summary', 'Done.', '', '## Risks', 'None.', ''])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('reports a required section that is not in the document', () => {
    const documentText = joinLines(['## Summary', 'Done.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-missing', sectionHeading: 'Risks' }])
  })

  it('reports a required section that has no text', () => {
    const documentText = joinLines(['## Summary', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-empty', sectionHeading: 'Summary' }])
  })

  it('takes a section with only spaces and empty lines for a section without text', () => {
    const documentText = joinLines(['## Summary', '', '   ', '\t', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-empty', sectionHeading: 'Summary' }])
  })

  it('finds no problem in a section that is not required and is not in the document', () => {
    const documentText = joinLines(['## Summary', 'Done.', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('finds no problem in a section that is not required and has text', () => {
    const documentText = joinLines([
      '## Summary',
      'Done.',
      '## Risks',
      'None.',
      '## Notes',
      'More.'
    ])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('reports a section that is not required and is in the document without text', () => {
    const documentText = joinLines(['## Summary', 'Done.', '## Risks', 'None.', '## Notes'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-empty', sectionHeading: 'Notes' }])
  })

  it('reports once a section that is in the document more than once', () => {
    const documentText = joinLines(['## Summary', 'Done.', '## Risks', 'None.', '## Summary', ''])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([
      { code: 'section-repeated', sectionHeading: 'Summary' }
    ])
  })

  it('reports the problems in the order of the sections of the form', () => {
    const documentText = joinLines(['## Notes', '## Summary'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([
      { code: 'section-empty', sectionHeading: 'Summary' },
      { code: 'section-missing', sectionHeading: 'Risks' },
      { code: 'section-empty', sectionHeading: 'Notes' }
    ])
  })

  it.each([
    { code: 'section-missing', documentText: '## Summary\nDone.' },
    { code: 'section-empty', documentText: '## Summary\nDone.\n## Risks' },
    {
      code: 'section-repeated',
      documentText: '## Summary\nDone.\n## Risks\nNone.\n## Risks\nNone.'
    }
  ] as const)('names the section in the message of the problem $code', ({ code, documentText }) => {
    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toHaveLength(1)
    expect(documentProblems[0]?.code).toBe(code)
    expect(documentProblems[0]?.message).toContain('"Risks"')
  })

  it.each([{ fence: '```' }, { fence: '~~~' }])(
    'does not take a line inside a code block of $fence for the heading of a section',
    ({ fence }) => {
      const documentText = joinLines([
        '## Summary',
        fence,
        '## Summary',
        fence,
        '## Risks',
        'None.'
      ])

      const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

      expect(documentProblems).toStrictEqual([])
    }
  )

  it('does not find a section whose heading is only inside a code block', () => {
    const documentText = joinLines(['## Summary', 'Done.', '```sh', '## Risks', '```'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-missing', sectionHeading: 'Risks' }])
  })

  it('takes a deeper heading for the text of its section', () => {
    const documentText = joinLines(['## Summary', '### Details', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('reads a document with carriage returns at the ends of its lines', () => {
    const documentText = '## Summary\r\nDone.\r\n## Risks\r\nNone.\r\n'

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('allows text before the first section', () => {
    const documentText = joinLines([
      '# Report',
      'Intro.',
      '## Summary',
      'Done.',
      '## Risks',
      'None.'
    ])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('allows a section that the form does not have', () => {
    const documentText = joinLines(['## Summary', 'Done.', '## Extra', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('ends a section at a section that the form does not have', () => {
    const documentText = joinLines(['## Summary', '## Extra', 'Text.', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-empty', sectionHeading: 'Summary' }])
  })

  it('finds a section whose heading line ends with spaces', () => {
    const documentText = joinLines(['## Summary  ', 'Done.', '## Risks\t', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('finds a section whose heading line ends with many tabs and a line separator', () => {
    const documentText = joinLines([
      '## Summary' + '\t'.repeat(1000) + '\u2028',
      'Done.',
      '## Risks',
      'None.'
    ])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toStrictEqual([])
  })

  it('does not find a section whose heading is written in another case', () => {
    const documentText = joinLines(['## summary', 'Done.', '## Risks', 'None.'])

    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, documentText)

    expect(documentProblems).toMatchObject([{ code: 'section-missing', sectionHeading: 'Summary' }])
  })

  it('reports every required section of the untouched template as a section without text', () => {
    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, DOCUMENT_KIND_PRESET.template)

    expect(documentProblems).toMatchObject([
      { code: 'section-empty', sectionHeading: 'Summary' },
      { code: 'section-empty', sectionHeading: 'Risks' }
    ])
  })

  it('reports every required section of an empty document as missing', () => {
    const documentProblems = checkDocumentText(DOCUMENT_KIND_PRESET, '')

    expect(documentProblems).toMatchObject([
      { code: 'section-missing', sectionHeading: 'Summary' },
      { code: 'section-missing', sectionHeading: 'Risks' }
    ])
  })

  it('finds no problems in any document of a form without sections', () => {
    const documentKindPreset = buildDocumentKindPreset('report', { sections: [] })

    const documentProblems = checkDocumentText(documentKindPreset, 'Any text.\n## Any heading')

    expect(documentProblems).toStrictEqual([])
  })
})

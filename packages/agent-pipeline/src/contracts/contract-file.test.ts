import { describe, expect, it } from 'vitest'

import { checkContractFile, CONTRACT_FILES, formatContractTemplate } from './contract-file.js'

const HANDOVER = [
  '## Done',
  '',
  'sum.ts adds two numbers.',
  '',
  '## In progress',
  '',
  'Negative numbers in sum.test.ts.',
  '',
  '## Next steps',
  '',
  '1. Test negative numbers.',
  '',
  '## Open questions',
  '',
  'None.',
  ''
].join('\n')

describe('formatContractTemplate', () => {
  it('writes every section of the file as a heading with its guidance in order', () => {
    expect(formatContractTemplate('handover')).toBe(
      [
        '## Done',
        '',
        'What is finished, file by file.',
        '',
        '## In progress',
        '',
        'What is started and where it stopped.',
        '',
        '## Next steps',
        '',
        'The next steps in order.',
        '',
        '## Open questions',
        '',
        'What is unclear. Write "None" when nothing is.',
        ''
      ].join('\n')
    )
  })
})

describe('checkContractFile', () => {
  it('accepts a file with every section filled', () => {
    expect(checkContractFile('handover', HANDOVER)).toEqual({
      isValid: true,
      missingSections: [],
      emptySections: [],
      characterCount: HANDOVER.length,
      maxCharacterCount: CONTRACT_FILES.handover.maxCharacterCount
    })
  })

  it('names the sections the file lacks', () => {
    const text = HANDOVER.replace('## In progress', 'In progress:')

    expect(checkContractFile('handover', text)).toMatchObject({
      isValid: false,
      missingSections: ['In progress']
    })
  })

  it('names the sections without text', () => {
    const text = HANDOVER.replace('Negative numbers in sum.test.ts.', '   ')

    expect(checkContractFile('handover', text)).toMatchObject({
      isValid: false,
      emptySections: ['In progress']
    })
  })

  it('counts a section that only repeats its guidance as empty', () => {
    const check = checkContractFile('handover', formatContractTemplate('handover'))

    expect(check).toMatchObject({
      isValid: false,
      emptySections: ['Done', 'In progress', 'Next steps', 'Open questions']
    })
  })

  it('accepts a heading with spaces after it', () => {
    const text = HANDOVER.replace('## Next steps', '## Next steps   ')

    expect(checkContractFile('handover', text)).toMatchObject({ isValid: true })
  })

  it('accepts a file of exactly the size limit', () => {
    const text = HANDOVER.padEnd(CONTRACT_FILES.handover.maxCharacterCount, '.')

    expect(checkContractFile('handover', text)).toMatchObject({ isValid: true })
  })

  it('rejects a file longer than the size limit', () => {
    const text = HANDOVER.padEnd(CONTRACT_FILES.handover.maxCharacterCount + 1, '.')

    expect(checkContractFile('handover', text)).toMatchObject({
      isValid: false,
      characterCount: CONTRACT_FILES.handover.maxCharacterCount + 1
    })
  })

  it.each([
    { kind: 'report', headings: ['Changes', 'Decisions', 'Open questions'] },
    { kind: 'handover', headings: ['Done', 'In progress', 'Next steps', 'Open questions'] },
    { kind: 'review', headings: ['Findings'] }
  ] as const)('expects the sections $headings in the $kind', ({ kind, headings }) => {
    const text = headings.map((heading) => `## ${heading}\n\nNone.\n`).join('\n')

    expect(checkContractFile(kind, text)).toMatchObject({ isValid: true })
    expect(checkContractFile(kind, '')).toMatchObject({ missingSections: headings })
  })
})

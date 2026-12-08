import { describe, expect, it } from 'vitest'

import { checkContractFile, formatContractTemplate, readContractSection } from './contract-file.js'
import type { TContractForm } from './contract-file.types.js'

const HANDOVER_FORM: TContractForm = {
  maxCharacterCount: 8_000,
  sections: [
    { heading: 'Done', guidance: 'What is finished, file by file.' },
    { heading: 'In progress', guidance: 'What is started and where it stopped.' },
    { heading: 'Next steps', guidance: 'The next steps in order.' },
    { heading: 'Open questions', guidance: 'What is unclear. Write "None" when nothing is.' }
  ]
}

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
    expect(formatContractTemplate(HANDOVER_FORM)).toBe(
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
    expect(checkContractFile(HANDOVER_FORM, HANDOVER)).toEqual({
      isValid: true,
      missingSections: [],
      emptySections: [],
      characterCount: HANDOVER.length,
      maxCharacterCount: HANDOVER_FORM.maxCharacterCount
    })
  })

  it('names the sections the file lacks', () => {
    const text = HANDOVER.replace('## In progress', 'In progress:')

    expect(checkContractFile(HANDOVER_FORM, text)).toMatchObject({
      isValid: false,
      missingSections: ['In progress']
    })
  })

  it('names the sections without text', () => {
    const text = HANDOVER.replace('Negative numbers in sum.test.ts.', '   ')

    expect(checkContractFile(HANDOVER_FORM, text)).toMatchObject({
      isValid: false,
      emptySections: ['In progress']
    })
  })

  it('counts a section that only repeats its guidance as empty', () => {
    const check = checkContractFile(HANDOVER_FORM, formatContractTemplate(HANDOVER_FORM))

    expect(check).toMatchObject({
      isValid: false,
      emptySections: ['Done', 'In progress', 'Next steps', 'Open questions']
    })
  })

  it('accepts a heading with spaces after it', () => {
    const text = HANDOVER.replace('## Next steps', '## Next steps   ')

    expect(checkContractFile(HANDOVER_FORM, text)).toMatchObject({ isValid: true })
  })

  it('accepts a file of exactly the size limit', () => {
    const text = HANDOVER.padEnd(HANDOVER_FORM.maxCharacterCount, '.')

    expect(checkContractFile(HANDOVER_FORM, text)).toMatchObject({ isValid: true })
  })

  it('rejects a file longer than the size limit', () => {
    const text = HANDOVER.padEnd(HANDOVER_FORM.maxCharacterCount + 1, '.')

    expect(checkContractFile(HANDOVER_FORM, text)).toMatchObject({
      isValid: false,
      characterCount: HANDOVER_FORM.maxCharacterCount + 1
    })
  })
})

describe('readContractSection', () => {
  it('reads the text of a section without the space around it', () => {
    expect(readContractSection(HANDOVER, 'In progress')).toBe('Negative numbers in sum.test.ts.')
  })

  it('reads the text of the last section up to the end of the file', () => {
    expect(readContractSection(HANDOVER, 'Open questions')).toBe('None.')
  })

  it('reads nothing for a section the file lacks', () => {
    expect(readContractSection(HANDOVER, 'Findings')).toBeUndefined()
  })
})

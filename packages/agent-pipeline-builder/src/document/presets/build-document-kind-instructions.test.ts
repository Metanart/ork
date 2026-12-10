import { describe, expect, it } from 'vitest'

import { buildDocumentKindInstructions } from './build-document-kind-instructions.js'
import { buildDocumentKindPreset } from './build-document-kind-preset.js'

describe('buildDocumentKindInstructions', () => {
  it('names the document kind and its purpose and lists its sections with what to write in each', () => {
    const documentKindPreset = buildDocumentKindPreset('report', {
      purpose: 'A custom purpose.',
      sections: [
        { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
        { heading: 'Risks', isRequired: true, instructions: 'What can go wrong.' }
      ]
    })

    const documentKindInstructions = buildDocumentKindInstructions(documentKindPreset)

    expect(documentKindInstructions).toBe(
      [
        'Document "report". A custom purpose. Sections:',
        '- "Summary": The short version.',
        '- "Risks": What can go wrong.'
      ].join('\n')
    )
  })

  it('marks a section that is not required', () => {
    const documentKindPreset = buildDocumentKindPreset('report', {
      purpose: 'A custom purpose.',
      sections: [
        { heading: 'Summary', isRequired: true, instructions: 'The short version.' },
        { heading: 'Notes', isRequired: false, instructions: 'Anything else.' }
      ]
    })

    const documentKindInstructions = buildDocumentKindInstructions(documentKindPreset)

    expect(documentKindInstructions).toBe(
      [
        'Document "report". A custom purpose. Sections:',
        '- "Summary": The short version.',
        '- "Notes" (only when it applies): Anything else.'
      ].join('\n')
    )
  })

  it('gives only the document kind and its purpose for a form without sections', () => {
    const documentKindPreset = buildDocumentKindPreset('report', {
      purpose: 'A custom purpose.',
      sections: []
    })

    const documentKindInstructions = buildDocumentKindInstructions(documentKindPreset)

    expect(documentKindInstructions).toBe('Document "report". A custom purpose.')
  })
})

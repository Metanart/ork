import { describe, expect, it } from 'vitest'

import { AGENT_DOCUMENT_TEXTS } from './agent-document-text.js'

describe('AGENT_DOCUMENT_TEXTS', () => {
  it('lists the unfinished documents with their guidance', () => {
    expect(
      AGENT_DOCUMENT_TEXTS.unfinishedDocuments({
        documents: [
          { path: '/session/report.md', guidance: 'List what is not done.' },
          { path: '/session/analysis.md', guidance: 'Name the parts you did not trace.' }
        ]
      })
    ).toBe(
      [
        'Documents you have not finished:',
        '- /session/report.md: List what is not done.',
        '- /session/analysis.md: Name the parts you did not trace.'
      ].join('\n')
    )
  })

  it('titles a form with its size limit', () => {
    expect(AGENT_DOCUMENT_TEXTS.formTitle({ title: 'The findings', maxCharacterCount: 8000 })).toBe(
      'The findings, at most 8000 characters:'
    )
  })
})
